import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Calendar, MapPin, Users, ArrowRight, Plane, Clock } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card } from "./ui/card";
import { getAirports, type Airport } from "../utils/api";

export function Home() {
  const navigate = useNavigate();
  const [tripType, setTripType] = useState<"one_way" | "round_trip">("one_way");
  const [airports, setAirports] = useState<Airport[]>([]);
  const [formData, setFormData] = useState({
    departureAirport: "ATL",
    arrivalAirport: "LAX",
    departureDate: "2023-01-02",
    departureWindowStart: "00:00",
    departureWindowEnd: "23:59",
    returnDate: "",
    returnWindowStart: "00:00",
    returnWindowEnd: "23:59",
    sortBy: "DepartureTime",
  });

  useEffect(() => {
    getAirports().then(setAirports).catch(() => setAirports([]));
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.departureAirport || !formData.arrivalAirport || !formData.departureDate) {
      alert("Please fill in all required fields");
      return;
    }

    if (tripType === "round_trip" && !formData.returnDate) {
      alert("Please select a return date for round trip");
      return;
    }

    navigate("/results", {
      state: {
        searchParams: {
          departureAirport: formData.departureAirport,
          arrivalAirport: formData.arrivalAirport,
          departureDate: formData.departureDate,
          departureWindowStart: formData.departureWindowStart,
          departureWindowEnd: formData.departureWindowEnd,
          returnDate: tripType === "round_trip" ? formData.returnDate : undefined,
          returnWindowStart: tripType === "round_trip" ? formData.returnWindowStart : undefined,
          returnWindowEnd: tripType === "round_trip" ? formData.returnWindowEnd : undefined,
          sortBy: formData.sortBy,
          tripType,
        },
      },
    });
  };

  return (
    <div>
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-blue-600 to-blue-800 text-white overflow-hidden">
        {/* Decorative plane silhouette */}
        <div className="absolute inset-0 flex items-center justify-end pr-20 pointer-events-none opacity-10">
          <Plane className="size-[420px] text-white rotate-12" />
        </div>

        <div className="container mx-auto px-4 py-16 relative">
          <div className="max-w-3xl mb-8">
            <h1 className="text-5xl font-light">Book Your Next Adventure</h1>
          </div>

          {/* Search Card */}
          <Card className="bg-white p-6 shadow-2xl">
            {/* Trip Type Toggle */}
            <div className="flex gap-3 mb-6">
              {(["round_trip", "one_way"] as const).map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTripType(type)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    tripType === type
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {type === "round_trip" ? "Round Trip" : "One Way"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit}>
              <datalist id="airports">
                {airports.map(a => (
                  <option key={a.code} value={a.code}>{a.displayName}</option>
                ))}
              </datalist>

              {/* Main row */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <div>
                  <Label htmlFor="from" className="text-slate-700 mb-2 block">From</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <Input
                      id="from"
                      list="airports"
                      placeholder="City or Airport"
                      value={formData.departureAirport}
                      onChange={e => setFormData({ ...formData, departureAirport: e.target.value })}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="to" className="text-slate-700 mb-2 block">To</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <Input
                      id="to"
                      list="airports"
                      placeholder="City or Airport"
                      value={formData.arrivalAirport}
                      onChange={e => setFormData({ ...formData, arrivalAirport: e.target.value })}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="departDate" className="text-slate-700 mb-2 block">Depart</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <Input
                      id="departDate"
                      type="date"
                      value={formData.departureDate}
                      onChange={e => setFormData({ ...formData, departureDate: e.target.value })}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                {tripType === "round_trip" ? (
                  <div>
                    <Label htmlFor="returnDate" className="text-slate-700 mb-2 block">Return</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input
                        id="returnDate"
                        type="date"
                        value={formData.returnDate}
                        onChange={e => setFormData({ ...formData, returnDate: e.target.value })}
                        className="pl-10"
                        required
                        min={formData.departureDate}
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="sortBy" className="text-slate-700 mb-2 block">Sort by</Label>
                    <select
                      id="sortBy"
                      value={formData.sortBy}
                      onChange={e => setFormData({ ...formData, sortBy: e.target.value })}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="DepartureTime">Departure time</option>
                      <option value="ArrivalTime">Arrival time</option>
                      <option value="TravelTime">Total travel time</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Time window row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div>
                  <Label className="text-slate-700 mb-2 block">Depart window start</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <Input
                      type="time"
                      value={formData.departureWindowStart}
                      onChange={e => setFormData({ ...formData, departureWindowStart: e.target.value })}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-slate-700 mb-2 block">Depart window end</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <Input
                      type="time"
                      value={formData.departureWindowEnd}
                      onChange={e => setFormData({ ...formData, departureWindowEnd: e.target.value })}
                      className="pl-10"
                    />
                  </div>
                </div>
                {tripType === "round_trip" && <>
                  <div>
                    <Label className="text-slate-700 mb-2 block">Return window start</Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input
                        type="time"
                        value={formData.returnWindowStart}
                        onChange={e => setFormData({ ...formData, returnWindowStart: e.target.value })}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-slate-700 mb-2 block">Return window end</Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input
                        type="time"
                        value={formData.returnWindowEnd}
                        onChange={e => setFormData({ ...formData, returnWindowEnd: e.target.value })}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </>}
              </div>

              <Button
                type="submit"
                className="w-full md:w-auto px-8 py-6 text-lg bg-blue-600 hover:bg-blue-700"
              >
                Search Flights
                <ArrowRight className="ml-2 size-5" />
              </Button>
            </form>

            <p className="mt-4 text-xs text-slate-400">
              Demo data is dated around late 2022 – early 2023. Try ATL → LAX on 2023-01-02.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
