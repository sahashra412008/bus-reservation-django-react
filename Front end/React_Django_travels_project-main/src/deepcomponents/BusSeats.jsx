import axios from 'axios'
import React, { useState, useEffect, useRef } from 'react' // 1. Added useRef here
import { useParams, useNavigate, useLocation } from 'react-router-dom'

const BusSeats = ({ token }) => {
    const [bus, setBus] = useState(null)
    const [seats, setSeats] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState(null)
    const [selectedSeat, setSelectedSeat] = useState(null)
    
    // UI Modal Visibility and Input States
    const [showPassengerModal, setShowPassengerModal] = useState(false)
    const [passengerName, setPassengerName] = useState('')
    const [passengerAge, setPassengerAge] = useState('')
    const [passengerGender, setPassengerGender] = useState('Female')
    
    // Bottom Booking Summary States
    const [confirmedPassenger, setConfirmedPassenger] = useState(null)

    // 2. Created a reference target variable for the booking summary block
    const summaryRef = useRef(null)

    const { busId } = useParams()
    const navigate = useNavigate()
    const location = useLocation()

    // Read the injected date filter string out from URL context
    const queryParams = new URLSearchParams(location.search)
    const travelDate = queryParams.get('date') || new Date().toISOString().split('T')[0]

    useEffect(() => {
        const fetchBusDetails = async () => {
            try {
                // Pass date parameters back to Django API to verify contextual bookings
                const response = await axios(`http://localhost:8000/api/buses/${busId}?date=${travelDate}`)
                setBus(response.data)
                setSeats(response.data.seats || [])
            } catch (error) {
                console.log('Error in fetching details', error)
                setError('Failed to load bus details. Please try again later.')
            } finally {
                setIsLoading(false)
            }
        }
        fetchBusDetails()
    }, [busId, travelDate])

    const handleSeatClick = (seat) => {
        if (!token) {
            alert('Please login to book a seat');
            navigate('/login');
            return;
        }
        setSelectedSeat(seat)
        setShowPassengerModal(true)
    }

    const handleConfirmReservation = (e) => {
        e.preventDefault();
        if (!passengerName || !passengerAge) {
            alert('Please fill out all passenger details.');
            return;
        }

        if (parseInt(passengerAge, 10) >= 60) {
            alert("Passengers aged 60+ are recommended a lower-front seat for comfort.");
        }

        setConfirmedPassenger({
            name: passengerName,
            age: passengerAge,
            gender: passengerGender,
            seatNumber: selectedSeat.seat_number,
            type: selectedSeat.seat_number.includes('A') || selectedSeat.seat_number.includes('D') ? 'Window' : 'Aisle',
            price: bus?.price || 650
        });

        setShowPassengerModal(false);

        // 3. Smoothly scroll down right after state updates and DOM recalculates
        setTimeout(() => {
            if (summaryRef.current) {
                summaryRef.current.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        }, 100); 
    };

    const handleCheckoutFlow = async () => {
        if (!confirmedPassenger || !selectedSeat) return;

        alert(`Proceeding to checkout for travel date: ${travelDate}...`);

        try {
            await axios.post(
                'http://localhost:8000/api/booking/',
                { 
                    seat: selectedSeat.id,
                    travel_date: travelDate // Pass selected filter travel date payload down to backend
                },
                {
                    headers: {
                        Authorization: `Token ${token}`,
                    },
                }
            );
            
            alert('Booking successful!');
            
            setSeats((prevSeats) =>
                prevSeats.map((s) =>
                    s.id === selectedSeat.id ? { ...s, is_booked: true } : s
                )
            );
            
            setConfirmedPassenger(null);
            setSelectedSeat(null);
            setPassengerName('');
            setPassengerAge('');
            setPassengerGender('Female');
            
        } catch (error) {
            alert(error.response?.data?.error || 'Booking action rejected.');
        }
    };

    const renderSeatRows = () => {
        const rows = [];
        for (let i = 0; i < seats.length; i += 4) {
            rows.push(seats.slice(i, i + 4));
        }

        return rows.map((row, rowIndex) => {
            const hasEmergencyExit = rowIndex === 2 || rowIndex === 5;

            return (
                <React.Fragment key={rowIndex}>
                    {hasEmergencyExit && (
                        <div className="flex items-center justify-between w-full max-w-xl mx-auto my-4 px-2">
                            <div className="bg-red-600 text-white text-[10px] font-black px-3 py-1 rounded-md animate-pulse shadow-sm tracking-wider">
                                🚨 EMERGENCY EXIT (BREAK GLASS)
                            </div>
                            <div className="h-[2px] bg-dashed bg-red-400 flex-grow mx-4"></div>
                            <div className="bg-red-600 text-white text-[10px] font-black px-3 py-1 rounded-md animate-pulse shadow-sm tracking-wider">
                                EMERGENCY EXIT 🚨
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-center gap-3 mb-3">
                        <div className="flex gap-3">
                            {row[0] && renderSingleSeat(row[0])}
                            {row[1] && renderSingleSeat(row[1])}
                        </div>

                        <div className="w-14 text-center text-slate-400 text-xs font-black tracking-widest uppercase select-none">
                            Aisle
                        </div>

                        <div className="flex gap-3">
                            {row[2] && renderSingleSeat(row[2])}
                            {row[3] && renderSingleSeat(row[3])}
                        </div>
                    </div>
                </React.Fragment>
            );
        });
    };

    const renderSingleSeat = (seat) => {
        const isSelected = selectedSeat?.id === seat.id;
        const isBooked = seat.is_booked;

        const index = seats.findIndex(s => s.id === seat.id);
        const isFemaleAdjacentMock = index === 1 || index === 9 || index === 11;

        let seatStyles = "bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300";
        
        if (isBooked) {
            seatStyles = "bg-slate-700 border-slate-800 text-white cursor-not-allowed";
        } else if (isSelected) {
            seatStyles = "bg-blue-600 border-blue-700 text-white shadow-md shadow-blue-200";
        } else if (isFemaleAdjacentMock) {
            seatStyles = "bg-pink-100 border-pink-300 text-pink-700 hover:bg-pink-200/60";
        }

        const seatType = seat.seat_number.includes('A') || seat.seat_number.includes('D') ? 'Window' : 'Aisle';

        return (
            <button
                type="button"
                onClick={() => !isBooked && handleSeatClick(seat)}
                disabled={isBooked}
                className={`w-16 h-20 rounded-xl border flex flex-col justify-between p-2 transition transform active:scale-95 cursor-pointer select-none text-left ${seatStyles}`}
            >
                <div className="flex justify-between items-start w-full">
                    <span className="text-sm font-black tracking-tight">{seat.seat_number}</span>
                    <span className={`w-2 h-2 rounded-full ${isBooked ? 'bg-slate-400' : isSelected ? 'bg-white' : isFemaleAdjacentMock ? 'bg-pink-400' : 'bg-green-400'}`}></span>
                </div>
                <div className="mt-2">
                    <p className="text-[10px] opacity-70 font-semibold leading-none">{seatType}</p>
                    <p className="text-xs font-bold mt-0.5">₹{bus?.price || 650}</p>
                </div>
            </button>
        );
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        )
    }

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl min-h-screen relative">
            
            <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight mb-1">Royal Wings Seat Selection</h1>
                <p className="text-sm font-bold text-slate-500">
                    Royal Wings • {bus?.origin} → {bus?.destination} • {bus?.start_time} - {bus?.reach_time} <span className="text-indigo-600 font-extrabold ml-1">({travelDate})</span>
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start mb-12">
                <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex justify-between items-center mb-6 border-b pb-4 border-slate-200">
                        <div className="flex gap-4 text-xs font-bold text-slate-600">
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-white border rounded"></span> Available</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-pink-100 border border-pink-300 rounded"></span> Female-adjacent</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-blue-600 rounded"></span> Selected</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-slate-700 rounded"></span> Booked</span>
                        </div>
                        <div className="border border-slate-300 px-2 py-1 rounded text-[10px] font-black text-slate-400 uppercase tracking-widest">Driver</div>
                    </div>

                    <div className="py-2">
                        {renderSeatRows()}
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                    <h3 className="text-sm font-black text-slate-900 mb-2">Selected Seat</h3>
                    {confirmedPassenger ? (
                        <div className="text-sm font-bold text-green-600 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-green-500"></span>
                            Seat details filled out successfully. Check summary below!
                        </div>
                    ) : selectedSeat ? (
                        <p className="text-sm font-bold text-blue-600">Form currently open in pop-up window...</p>
                    ) : (
                        <p className="text-xs font-medium text-slate-500 leading-relaxed">
                            Click on an available seat below to enter passenger details and confirm the booking. No seat selected yet.
                        </p>
                    )}
                </div>
            </div>

            {showPassengerModal && selectedSeat && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] transition-opacity"
                        onClick={() => { setShowPassengerModal(false); setSelectedSeat(null); }}
                    ></div>

                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full z-10 overflow-hidden transform transition-all p-6 relative">
                        <button 
                            type="button"
                            onClick={() => { setShowPassengerModal(false); setSelectedSeat(null); }}
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition text-lg font-bold"
                        >
                            ✕
                        </button>

                        <div className="mb-4">
                            <h3 className="text-xl font-black text-slate-900">Passenger Details</h3>
                            <p className="text-xs font-bold text-slate-500 mt-0.5">
                                Seat {selectedSeat.seat_number} • {selectedSeat.seat_number.includes('A') || selectedSeat.seat_number.includes('D') ? 'Window' : 'Aisle'} • ₹{bus?.price || 650}
                            </p>
                        </div>

                        <form onSubmit={handleConfirmReservation} className="space-y-4">
                            <div>
                                <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">Passenger Name</label>
                                <input 
                                    type="text"
                                    required
                                    value={passengerName}
                                    onChange={(e) => setPassengerName(e.target.value)}
                                    placeholder="Enter full name"
                                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold text-sm text-slate-800"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">Age</label>
                                <input 
                                    type="number"
                                    required
                                    value={passengerAge}
                                    onChange={(e) => setPassengerAge(e.target.value)}
                                    placeholder="Enter age"
                                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold text-sm text-slate-800"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">Gender</label>
                                <select 
                                    value={passengerGender}
                                    onChange={(e) => setPassengerGender(e.target.value)}
                                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-black text-sm text-slate-700 cursor-pointer"
                                >
                                    <option value="Female">Female</option>
                                    <option value="Male">Male</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div className="pt-2">
                                <button 
                                    type="submit"
                                    className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl shadow-md transition transform active:scale-95 text-sm tracking-wide text-center"
                                >
                                    Confirm Reservation
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 4. Connected reference node right into the container container layout component */}
            {confirmedPassenger && (
                <div ref={summaryRef} className="bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden max-w-4xl mx-auto mt-6">
                    <div className="bg-slate-50 px-6 py-3 border-b border-slate-200">
                        <h3 className="text-base font-black text-slate-900 tracking-tight">Booking Summary</h3>
                    </div>
                    <div className="p-6">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs font-black text-slate-400 uppercase tracking-wider">
                                    <th className="pb-3 font-black">Passenger</th>
                                    <th className="pb-3 font-black">Seat</th>
                                    <th className="pb-3 font-black">Type</th>
                                    <th className="pb-3 font-black text-right">Price</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="text-sm font-bold text-slate-800 border-b border-slate-100">
                                    <td className="py-4">{confirmedPassenger.name}</td>
                                    <td className="py-4">{confirmedPassenger.seatNumber}</td>
                                    <td className="py-4 font-normal text-slate-500">{confirmedPassenger.type}</td>
                                    <td className="py-4 text-right">₹{confirmedPassenger.price}</td>
                                </tr>
                                <tr className="text-slate-900 font-black">
                                    <td colSpan="2" className="pt-4 text-base">Total</td>
                                    <td colSpan="2" className="pt-4 text-right text-base">₹{confirmedPassenger.price}</td>
                                </tr>
                            </tbody>
                        </table>

                        <div className="flex justify-start mt-6">
                            <button
                                type="button"
                                onClick={handleCheckoutFlow}
                                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transition transform active:scale-95 text-sm"
                            >
                                Checkout
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default BusSeats;