import { useLocation, useNavigate, Link } from "react-router";
import { useState, useEffect } from "react";
import { ArrowRight, Plane, Armchair } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import {
  getSeats,
  createReservation,
  type Itinerary,
  type Seat,
  type SelectedSeat,
  type SearchParams,
} from "../utils/api";

function fmtTime(value: string) {
  return value?.split(" ")[1]?.slice(0, 5) ?? value;
}

export function SeatSelection() {
  const location = useLocation();
  const navigate = useNavigate();

  const outboundItinerary: Itinerary | undefined = location.state?.outboundItinerary;
  const returnItinerary: Itinerary | undefined = location.state?.returnItinerary;
  const searchParams: (SearchParams & { tripType?: string }) | undefined = location.state?.searchParams;

  const allLegs = [
    ...(outboundItinerary?.legs ?? []),
    ...(returnItinerary?.legs ?? []),
  ];

  const [seatMap, setSeatMap] = useState<Record<string, Seat[]>>({});
  const [selectedSeats, setSelectedSeats] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!outboundItinerary) { navigate("/"); return; }

    Promise.all(
      allLegs.map(async leg => [leg.flightKey, (await getSeats(leg.flightKey)).seats] as const)
    )
      .then(entries => setSeatMap(Object.fromEntries(entries)))
      .catch(err => setError(err instanceof Error ? err.message : "Could not load seats"))
      .finally(() => setLoading(false));
  }, []);

  if (!outboundItinerary || !searchParams) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl text-slate-900 mb-4">No flight selected</h2>
        <Link to="/"><Button>Back to Search</Button></Link>
      </div>
    );
  }

  const handleConfirm = async () => {
    const selected: SelectedSeat[] = allLegs
      .map(leg => ({ flightKey: leg.flightKey, seatNumber: selectedSeats[leg.flightKey] }))
      .filter(s => s.seatNumber);

    if (selected.length !== allLegs.length) {
      setError("Please select one seat for every flight leg.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await createReservation(
        outboundItinerary.legs,
        returnItinerary?.legs ?? [],
        selected,
      );
      navigate("/confirmation", {
        state: {
          confirmation: res,
          outboundItinerary,
          returnItinerary,
          searchParams,
          selectedSeats,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reservation failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl text-slate-900 mb-2">Reserve Seats</h1>
        <p className="text-slate-600">
          Select one seat per flight leg. Seats are reserved in a transaction when you confirm.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-slate-500">Loading seat maps…</div>
      ) : (
        <div className="space-y-6">
          {allLegs.map(leg => (
            <Card key={leg.flightKey} className="p-6">
              {/* Leg header */}
              <div className="flex items-center gap-3 mb-5">
                <div className="bg-blue-600 p-2 rounded-lg">
                  <Plane className="size-4 text-white" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{leg.airline} {leg.flightNumber}</div>
                  <div className="text-sm text-slate-500 flex items-center gap-1">
                    {leg.departCode} {fmtTime(leg.departLocalDateTime)}
                    <ArrowRight className="size-3" />
                    {leg.arriveCode} {fmtTime(leg.arriveLocalDateTime)}
                  </div>
                </div>
                {selectedSeats[leg.flightKey] && (
                  <span className="ml-auto text-sm text-blue-600 font-medium flex items-center gap-1">
                    <Armchair className="size-4" />
                    Seat {selectedSeats[leg.flightKey]} selected
                  </span>
                )}
              </div>

              {/* Seat grid */}
              <div className="grid grid-cols-8 gap-2 sm:grid-cols-10 md:grid-cols-12">
                {(seatMap[leg.flightKey] ?? []).map(seat => (
                  <button
                    key={seat.seatNumber}
                    disabled={!seat.isAvailable}
                    onClick={() =>
                      setSelectedSeats({ ...selectedSeats, [leg.flightKey]: seat.seatNumber })
                    }
                    className={[
                      "rounded-md border py-2 text-xs font-medium transition",
                      seat.isAvailable
                        ? selectedSeats[leg.flightKey] === seat.seatNumber
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:bg-blue-50"
                        : "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-300 line-through",
                    ].join(" ")}
                  >
                    {seat.seatNumber}
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="flex gap-4 mt-6">
        <Button
          variant="outline"
          onClick={() => navigate(-1)}
        >
          ← Back
        </Button>
        <Button
          className="bg-blue-600 hover:bg-blue-700"
          disabled={submitting || loading}
          onClick={handleConfirm}
        >
          {submitting ? "Creating reservation…" : "Confirm Reservation"}
          <ArrowRight className="ml-2 size-4" />
        </Button>
      </div>
    </div>
  );
}
