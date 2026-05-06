import { useLocation, Link } from "react-router";
import { CheckCircle, ArrowRight } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import type { ReservationResponse, Itinerary, SearchParams } from "../utils/api";

function fmtTime(value: string) {
  return value?.split(" ")[1]?.slice(0, 5) ?? value;
}

export function Confirmation() {
  const location = useLocation();

  const confirmation: ReservationResponse | undefined = location.state?.confirmation;
  const outboundItinerary: Itinerary | undefined = location.state?.outboundItinerary;
  const returnItinerary: Itinerary | undefined = location.state?.returnItinerary;
  const searchParams: (SearchParams & { tripType?: string }) | undefined = location.state?.searchParams;
  const selectedSeats: Record<string, string> = location.state?.selectedSeats ?? {};

  if (!confirmation || !outboundItinerary || !searchParams) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl text-slate-900 mb-4">No booking information found</h2>
        <Link to="/"><Button>Back to Home</Button></Link>
      </div>
    );
  }

  const isRoundTrip = !!returnItinerary;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">

        {/* Success header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center size-20 bg-green-100 rounded-full mb-4">
            <CheckCircle className="size-10 text-green-600" />
          </div>
          <h1 className="text-4xl text-slate-900 mb-2">Booking Confirmed!</h1>
          <p className="text-xl text-slate-600">Your flight has been successfully reserved</p>
        </div>

        {/* Booking reference */}
        <Card className="p-6 mb-6 bg-blue-50 border-blue-200">
          <div className="text-center">
            <div className="text-sm text-slate-600 mb-1">Booking Reference</div>
            <div className="text-3xl tracking-widest font-bold text-slate-900 mb-2">
              {confirmation.confirmationCode}
            </div>
            <p className="text-sm text-slate-600">
              Please save this reference number for your records
            </p>
          </div>
        </Card>

        {/* Outbound flight details */}
        <ItineraryCard
          title={isRoundTrip ? "Outbound Flight" : "Flight Details"}
          itinerary={outboundItinerary}
          selectedSeats={selectedSeats}
        />

        {/* Return flight details */}
        {isRoundTrip && returnItinerary && (
          <ItineraryCard
            title="Return Flight"
            itinerary={returnItinerary}
            selectedSeats={selectedSeats}
          />
        )}

        {/* Trip summary */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl text-slate-900 mb-4">Trip Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Trip type</span>
              <span className="text-slate-900">{isRoundTrip ? "Round Trip" : "One Way"}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Seats reserved</span>
              <span className="text-slate-900">{confirmation.reservedSeats}</span>
            </div>
          </div>
        </Card>

        {/* What's next */}
        <Card className="p-6 bg-slate-50 mb-8">
          <h3 className="text-lg text-slate-900 mb-4">What's Next?</h3>
          <ul className="space-y-2 text-sm text-slate-600">
            {[
              "Check-in opens 24 hours before departure",
              "Please arrive at the airport at least 2 hours before departure",
              "Bring a valid ID and your booking reference",
            ].map(item => (
              <li key={item} className="flex gap-2">
                <CheckCircle className="size-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="text-center">
          <Link to="/">
            <Button className="bg-blue-600 hover:bg-blue-700">
              Book Another Flight
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function ItineraryCard({
  title, itinerary, selectedSeats,
}: {
  title: string;
  itinerary: Itinerary;
  selectedSeats: Record<string, string>;
}) {
  const firstLeg = itinerary.legs[0];
  const lastLeg = itinerary.legs[itinerary.legs.length - 1];

  return (
    <Card className="p-6 mb-6">
      <h2 className="text-xl text-slate-900 mb-6">{title}</h2>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-sm text-slate-500 mb-1">Airline</div>
            <div className="text-slate-900">{firstLeg.airline}</div>
            <div className="text-sm text-slate-600">{firstLeg.flightNumber}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 mb-1">Stops</div>
            <div className="text-slate-900">
              {itinerary.stops === 0 ? "Non-stop" : `${itinerary.stops} stop(s)`}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-slate-500 mb-1">Departure</div>
            <div className="text-lg text-slate-900">{fmtTime(firstLeg.departLocalDateTime)}</div>
            <div className="text-sm text-slate-600">{firstLeg.departCode}</div>
            <div className="text-xs text-slate-500">{firstLeg.departAirport}</div>
            <div className="text-xs text-slate-400">{firstLeg.departTimeZone}</div>
          </div>
          <div>
            <div className="text-sm text-slate-500 mb-1">Arrival</div>
            <div className="text-lg text-slate-900">{fmtTime(lastLeg.arriveLocalDateTime)}</div>
            <div className="text-sm text-slate-600">{lastLeg.arriveCode}</div>
            <div className="text-xs text-slate-500">{lastLeg.arriveAirport}</div>
            <div className="text-xs text-slate-400">{lastLeg.arriveTimeZone}</div>
          </div>
        </div>

        {/* Seats per leg */}
        {itinerary.legs.some(l => selectedSeats[l.flightKey]) && (
          <div className="pt-4 border-t border-slate-200">
            <div className="text-sm text-slate-500 mb-1">Selected Seats</div>
            <div className="text-slate-900">
              {itinerary.legs
                .filter(l => selectedSeats[l.flightKey])
                .map(l => `${l.flightNumber}: ${selectedSeats[l.flightKey]}`)
                .join(", ")}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
