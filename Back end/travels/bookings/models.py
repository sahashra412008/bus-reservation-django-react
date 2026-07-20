from django.db import models
from django.contrib.auth.models import User

class Bus(models.Model):
    bus_name = models.CharField(max_length=100)
    number = models.CharField(max_length=20, unique=True)
    origin = models.CharField(max_length=50)
    destination = models.CharField(max_length=50)
    features = models.TextField()
    start_time = models.TimeField()
    reach_time = models.TimeField()
    no_of_seats = models.PositiveBigIntegerField()
    price = models.DecimalField(max_digits=8, decimal_places=2)

    def __str__(self):
        return f"{self.bus_name} {self.number} "


class Seat(models.Model):
    bus = models.ForeignKey('Bus', on_delete=models.CASCADE, related_name='seats')
    seat_number = models.CharField(max_length=10)
    # Note: We can leave this field here, but we won't use it anymore because 
    # booking state is calculated live based on the selected travel date.
    is_booked = models.BooleanField(default=False)

    def __str__(self):
        return f" {self.seat_number} "
    
class Booking(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    bus = models.ForeignKey(Bus, on_delete=models.CASCADE)
    seat = models.ForeignKey(Seat, on_delete=models.CASCADE)
    travel_date = models.DateField() # <-- ADDED FIELD TO TRACK DATES DYNAMICALLY
    booking_time = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username}-{self.bus.bus_name}-{self.travel_date}-{self.seat.seat_number}"
    
    @property
    def price(self):
        return self.bus.price
    @property
    def origin(self):
        return self.bus.origin
    @property
    def destination(self):
        return self.bus.destination