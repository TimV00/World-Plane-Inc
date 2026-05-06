import { useLocation, useNavigate, Link } from "react-router";
import { useState, useEffect } from "react";
import { ArrowRight, Plane, Circle } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import {
  searchFlights,
  type Itinerary,
  type FlightLeg,
  type SearchParams,
} from "../utils/api";

function fmtTime(value: string) {
  return value?.split(" ")[1]?.slice(0, 5) ?? value;
}

function fmtMinutes(value: number) {
  return `${Math.floor(value / 60)}h ${value % 60}m`;
}

export function SearchResults() {
  const location = useLocation();
  const navigate = useNavigate();

  const [searchParams] = useState<SearchParams & { tripType?: string }>(
    location.state?.searchParams ?? null
  );

  const [outbound, setOutbound] = useState<Itinerary[]>([]);
  const [returns, setReturns] = useState<Itinerary[]>([]);
  const [selectedOutbound, setSelectedOutbound] = useState<Itinerary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!searchParams) { navigate("/"); return; }

    setLoading(true);
    setError("");
    searchFlights(searchParams)
      .then(data => {
        setOutbound(data.outboundItineraries);
        setReturns(data.returnItineraries);
      })
      .catch(err => setError(err instanceof Error ? err.message : "Search failed"))
      .finally(() => setLoading(false));
  }, []);

  if (!searchParams) return null;

  const isRoundTrip = searchParams.tripType === "round_trip";

  const handleSelectOutbound = (itinerary: Itinerary) => {
    if (!isRoundTrip) {
      navigate("/seat-selection", { state: { outboundItinerary: itinerary, searchParams } });
    } else {
      setSelectedOutbound(itinerary);
      setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 100);
    }
  };

  const handleSelectReturn = (itinerary: Itinerary) => {
    navigate("/seat-selection", {
      state: { outboundItinerary: selectedOutbound, returnItinerary: itinerary, searchParams },
    });
  };

  return (
    <div className="container mx-auto px-4 py-8">

      {/* Search summary bar */}
      <div className="bg-white rounded-lg p-6 shadow-sm mb-8 border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-2xl text-slate-900">{searchParams.departureAirport}</div>
              <div className="text-sm text-slate-500">{searchParams.departureDate}</div>
            </div>
            <ArrowRight className="size-6 text-slate-400" />
            <div className="text-center">
              <div className="text-2xl text-slate-900">{searchParams.arrivalAirport}</div>
              <div className="text-sm text-slate-500">
                {isRoundTrip ? searchParams.returnDate : searchParams.departureDate}
              </div>
            </div>
          </div>
          <div className="text-slate-600">
            {isRoundTrip ? "Round Trip" : "One Way"}
          </div>
          <Link to="/">
            <Button variant="outline">Modify Search</Button>
          </Link>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-16 text-slate-500">Searching flights…</div>
      )}

      {/* Outbound flights */}
      {!loading && (
        <>
          <div className="mb-6">
            <h1 className="text-3xl text-slate-900 mb-2">Available Flights</h1>
            <p className="text-slate-600">{outbound.length} flights found</p>
          </div>

          <div className="space-y-4">
            {outbound.map(item => (
              <FlightCard
                key={item.itineraryId}
                item={item}
                selected={selectedOutbound?.itineraryId === item.itineraryId}
                onSelect={() => handleSelectOutbound(item)}
              />
            ))}
          </div>
        </>
      )}

      {/* Selected outbound banner + return flights */}
      {selectedOutbound && (
        <>
          <div className="my-8 p-6 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg text-slate-900 mb-2">Selected Outbound Flight</h3>
                <div className="flex items-center gap-4 text-sm text-slate-600">
                  <span>{selectedOutbound.legs[0].airline} {selectedOutbound.legs[0].flightNumber}</span>
                  <span className="text-slate-400">•</span>
                  <span>
                    {fmtTime(selectedOutbound.legs[0].departLocalDateTime)}
                    {" → "}
                    {fmtTime(selectedOutbound.legs[selectedOutbound.legs.length - 1].arriveLocalDateTime)}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span>
                    {selectedOutbound.legs[0].departCode}
                    {" → "}
                    {selectedOutbound.legs[selectedOutbound.legs.length - 1].arriveCode}
                  </span>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSelectedOutbound(null)}>
                Change Flight
              </Button>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-3xl text-slate-900 mb-2">Select Return Flight</h1>
            <p className="text-slate-600">{returns.length} flights found</p>
          </div>

          <div className="space-y-4">
            {returns.map(item => (
              <FlightCard
                key={item.itineraryId}
                item={item}
                selected={false}
                onSelect={() => handleSelectReturn(item)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Flight card ──────────────────────────────────────────────────────────────
function FlightCard({
  item, selected, onSelect,
}: {
  item: Itinerary;
  selected: boolean;
  onSelect: () => void;
}) {
  const firstLeg = item.legs[0];
  const lastLeg = item.legs[item.legs.length - 1];

  return (
    <Card className={`p-6 hover:shadow-lg transition-shadow ${selected ? "ring-2 ring-blue-500" : ""}`}>
      <div className="flex flex-col lg:flex-row lg:items-center gap-6">

        {/* Airline */}
        <div className="lg:w-32">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded">
              <Plane className="size-4 text-white" />
            </div>
            <div>
              <div className="text-sm text-slate-900">{firstLeg.airline}</div>
              <div className="text-xs text-blue-600">{firstLeg.flightNumber}</div>
            </div>
          </div>
        </div>

        {/* Route */}
        <div className="flex-1">
          <div className="flex items-center justify-between gap-8">
            {/* Departure */}
            <div className="text-center">
              <div className="text-3xl text-slate-900 mb-1">{fmtTime(firstLeg.departLocalDateTime)}</div>
              <div className="text-sm text-slate-600">{firstLeg.departCode}</div>
              <div className="text-xs text-slate-500">{firstLeg.departAirport}</div>
            </div>

            {/* Duration & stops */}
            <div className="flex-1 max-w-xs">
              <div className="text-center mb-2 text-sm text-slate-600">
                {fmtMinutes(item.totalTravelMinutes)}
              </div>
              <div className="relative">
                <div className="border-t-2 border-slate-300" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  {item.stops === 0 ? (
                    <Circle className="size-2 fill-slate-300 text-slate-300" />
                  ) : (
                    <div className="flex gap-1">
                      {Array.from({ length: item.stops }).map((_, i) => (
                        <Circle key={i} className="size-2 fill-slate-400 text-slate-400" />
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-center mt-2">
                <Badge variant={item.stops === 0 ? "default" : "secondary"} className="text-xs">
                  {item.stops === 0 ? "Non-stop" : `${item.stops} ${item.stops === 1 ? "stop" : "stops"}`}
                </Badge>
              </div>
            </div>

            {/* Arrival */}
            <div className="text-center">
              <div className="text-3xl text-slate-900 mb-1">{fmtTime(lastLeg.arriveLocalDateTime)}</div>
              <div className="text-sm text-slate-600">{lastLeg.arriveCode}</div>
              <div className="text-xs text-slate-500">{lastLeg.arriveAirport}</div>
            </div>
          </div>

          {/* Multi-leg breakdown */}
          {item.legs.length > 1 && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
              {item.legs.map(leg => (
                <div key={leg.flightKey} className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{leg.flightNumber}</span>
                  <span>{leg.departCode} {fmtTime(leg.departLocalDateTime)}</span>
                  <ArrowRight className="size-3" />
                  <span>{leg.arriveCode} {fmtTime(leg.arriveLocalDateTime)}</span>
                  <span className="text-slate-400">({leg.departTimeZone} → {leg.arriveTimeZone})</span>
                </div>
              ))}
              {item.totalLayoverMinutes > 0 && (
                <div className="text-xs text-slate-400">
                  Layover: {fmtMinutes(item.totalLayoverMinutes)}
                </div>
              )}
            </div>
          )}
        </div>

        {/* CTA */}
        <div className="lg:w-48 text-center lg:text-right">
          <Button onClick={onSelect} className="w-full bg-blue-600 hover:bg-blue-700">
            Select Flight
          </Button>
        </div>
      </div>
    </Card>
  );
}
