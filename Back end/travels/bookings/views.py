from django.contrib.auth import authenticate
from rest_framework.permissions import IsAuthenticated
from rest_framework.authtoken.models import Token
from rest_framework import status, generics
from rest_framework.views import APIView
from .serializers import UserRegisterSerializer, BusSerializer, BookingSerializer
from rest_framework.response import Response
from .models import Bus, Seat, Booking
from datetime import date

class RegisterView(APIView):
    def post(self, request):
        serializer = UserRegisterSerializer(data= request.data)
        if serializer.is_valid():
            user = serializer.save()
            token, created = Token.objects.get_or_create(user=user)
            return Response({'token':token.key}, status= status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
class LoginView(APIView):
    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(username= username, password=password)

        if user:
            token, created = Token.objects.get_or_create(user=user)
            return Response({
                'token':token.key,
                'user_id': user.id
            }, status=status.HTTP_200_OK)
        else:
            return Response({'error':'Invalid Credentials'}, status=status.HTTP_401_UNAUTHORIZED)


class BusListCreateView(generics.ListCreateAPIView):
    queryset = Bus.objects.all()
    serializer_class = BusSerializer


class BusDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Bus.objects.all()
    serializer_class = BusSerializer

    # OVERRIDE DETAILED RETRIEVAL TO CALCULATE REAL-TIME BOOKINGS
    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        
        # Capture date parameter sent from React (?date=YYYY-MM-DD)
        # Default to today if missing
        date_str = request.query_params.get('date')
        if date_str:
            try:
                # Clean up string in case timestamp details are attached to query params
                clean_date_str = str(date_str).split('T')[0]
                target_date = date.fromisoformat(clean_date_str)
            except ValueError:
                target_date = date.today()
        else:
            target_date = date.today()

        # Find all seat IDs occupied on this exact travel date
        booked_seat_ids = Booking.objects.filter(
            bus=instance,
            travel_date=target_date
        ).values_list('seat_id', flat=True)

        # Build dynamic payload response
        serializer = self.get_serializer(instance)
        data = serializer.data

        # Map dynamic availability properties explicitly inside the seats collection array
        updated_seats = []
        for seat in instance.seats.all():
            updated_seats.append({
                "id": seat.id,
                "seat_number": seat.seat_number,
                "is_booked": seat.id in booked_seat_ids  # True if booked for this specific date
            })
        
        data['seats'] = updated_seats
        return Response(data)


class BookingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        seat_id = request.data.get('seat')
        travel_date_str = request.data.get('travel_date') # Grab date sent from React

        if not travel_date_str:
            return Response({'error': 'Travel date parameter required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 1. DEFENSIVE PARSING & CLEANING OF THE DATE STRING
            # This strips away potential timestamp metadata (e.g. "2026-05-22T00:00:00.000Z" -> "2026-05-22")
            clean_date_str = str(travel_date_str).split('T')[0]
            
            try:
                booking_date = date.fromisoformat(clean_date_str)
            except ValueError:
                return Response({'error': f'Invalid date format received: {travel_date_str}. Use YYYY-MM-DD.'}, status=status.HTTP_400_BAD_REQUEST)

            # 2. STRICT PAST DATE BLOCKER
            if booking_date < date.today():
                return Response({'error': 'Cannot book tickets for a past date! Please select today or a future date.'}, status=status.HTTP_400_BAD_REQUEST)

            seat = Seat.objects.get(id=seat_id)
            
            # Check if a booking exists for this seat on this specific date
            is_already_booked = Booking.objects.filter(seat=seat, travel_date=booking_date).exists()
            if is_already_booked:
                return Response({'error': 'Seat already booked for this particular date'}, status=status.HTTP_400_BAD_REQUEST)

            # Create the reservation bound to the selected travel date
            bookings = Booking.objects.create(
                user=request.user,
                bus=seat.bus,
                seat=seat,
                travel_date=booking_date
            )
            serializer = BookingSerializer(bookings)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
            
        except Seat.DoesNotExist:
            return Response({'error':'Invalid Seat ID'}, status=status.HTTP_400_BAD_REQUEST)
        

class UserBookingView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        if request.user.id != user_id:
            return Response({'error':'Unauthorized'}, status=status.HTTP_401_UNAUTHORIZED)
        
        bookings = Booking.objects.filter(user_id= user_id)
        serializer = BookingSerializer(bookings, many=True)
        return Response(serializer.data)


# NEWLY ADDED CANCELLATION ENDPOINT VIEW INTEGRATION
class CancelBookingView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, booking_id):
        try:
            # Find the booking belonging directly to the logged-in user
            booking = Booking.objects.get(id=booking_id, user=request.user)
            
            # Delete the booking from the database so the seat opens back up instantly!
            booking.delete()
            
            return Response({'message': 'Ticket cancelled successfully'}, status=status.HTTP_200_OK)
        except Booking.DoesNotExist:
            return Response({'error': 'Ticket not found or unauthorized'}, status=status.HTTP_404_NOT_FOUND)