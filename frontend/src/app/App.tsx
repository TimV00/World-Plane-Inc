import { useEffect, useMemo, useState } from 'react';
import {
  Plane, Search, CalendarDays, Clock, ArrowRight, Armchair,
  CheckCircle2, MapPin, Circle,
} from 'lucide-react';
import {
  Airport, Itinerary, ReservationResponse, Seat, SelectedSeat,
  createReservation, getAirports, getSeats, searchFlights,
} from './utils/api';

// ─── Types ────────────────────────────────────────────────────────────────────
type Step = 'search' | 'results' | 'seats' | 'confirm';
type TripType = 'one_way' | 'round_trip';

type SearchForm = {
  tripType: TripType;
  departureAirport: string;
  arrivalAirport: string;
  departureDate: string;
  departureWindowStart: string;
  departureWindowEnd: string;
  returnDate: string;
  returnWindowStart: string;
  returnWindowEnd: string;
  sortBy: string;
};

const defaultForm: SearchForm = {
  tripType: 'one_way',
  departureAirport: 'ATL',
  arrivalAirport: 'LAX',
  departureDate: '2023-01-02',
  departureWindowStart: '00:00',
  departureWindowEnd: '23:59',
  returnDate: '',
  returnWindowStart: '00:00',
  returnWindowEnd: '23:59',
  sortBy: 'DepartureTime',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtLocal(value: string) {
  const [date, time] = value.split(' ');
  return { date, time: time?.slice(0, 5) ?? '' };
}

function minutes(value: number) {
  const h = Math.floor(value / 60);
  const m = value % 60;
  return `${h}h ${m}m`;
}

// ─── Shared primitives ────────────────────────────────────────────────────────
const inputCls =
  'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 pl-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100';

const btnBlue =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50';

const btnOutline =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

// ─── Field wrapper ────────────────────────────────────────────────────────────
function Field({
  label, icon: Icon, children,
}: {
  label: string;
  icon?: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
        )}
        {children}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [step, setStep] = useState<Step>('search');
  const [airports, setAirports] = useState<Airport[]>([]);
  const [form, setForm] = useState<SearchForm>(defaultForm);
  const [outbound, setOutbound] = useState<Itinerary[]>([]);
  const [returns, setReturns] = useState<Itinerary[]>([]);
  const [selectedOutbound, setSelectedOutbound] = useState<Itinerary | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<Itinerary | null>(null);
  const [seatMap, setSeatMap] = useState<Record<string, Seat[]>>({});
  const [selectedSeats, setSelectedSeats] = useState<Record<string, string>>({});
  const [confirmation, setConfirmation] = useState<ReservationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getAirports().then(setAirports).catch(() => setAirports([]));
  }, []);

  const legsToReserve = useMemo(
    () => [...(selectedOutbound?.legs ?? []), ...(selectedReturn?.legs ?? [])],
    [selectedOutbound, selectedReturn],
  );

  async function submitSearch(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true); setError('');
    try {
      const data = await searchFlights({
        departureAirport: form.departureAirport,
        arrivalAirport: form.arrivalAirport,
        departureDate: form.departureDate,
        departureWindowStart: form.departureWindowStart,
        departureWindowEnd: form.departureWindowEnd,
        returnDate: form.tripType === 'round_trip' ? form.returnDate : undefined,
        returnWindowStart: form.tripType === 'round_trip' ? form.returnWindowStart : undefined,
        returnWindowEnd: form.tripType === 'round_trip' ? form.returnWindowEnd : undefined,
        sortBy: form.sortBy,
      });
      setOutbound(data.outboundItineraries);
      setReturns(data.returnItineraries);
      setSelectedOutbound(null); setSelectedReturn(null);
      setSelectedSeats({}); setSeatMap({});
      setStep('results');
    } catch (err) { setError(err instanceof Error ? err.message : 'Search failed'); }
    finally { setLoading(false); }
  }

  async function goToSeats() {
    if (!selectedOutbound || (form.tripType === 'round_trip' && !selectedReturn)) {
      setError('Please select all required itineraries.'); return;
    }
    setLoading(true); setError('');
    try {
      const entries = await Promise.all(
        legsToReserve.map(async leg =>
          [leg.flightKey, (await getSeats(leg.flightKey)).seats] as const,
        ),
      );
      setSeatMap(Object.fromEntries(entries));
      setStep('seats');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load seats'); }
    finally { setLoading(false); }
  }

  async function submitReservation() {
    const selected: SelectedSeat[] = legsToReserve
      .map(leg => ({ flightKey: leg.flightKey, seatNumber: selectedSeats[leg.flightKey] }))
      .filter(s => s.seatNumber);
    if (selected.length !== legsToReserve.length) {
      setError('Select one available seat for every flight leg.'); return;
    }
    setLoading(true); setError('');
    try {
      const res = await createReservation(
        selectedOutbound!.legs, selectedReturn?.legs ?? [], selected,
      );
      setConfirmation(res);
      setStep('confirm');
    } catch (err) { setError(err instanceof Error ? err.message : 'Reservation failed'); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">

      {/* ── Navbar ───────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <button
            onClick={() => { setStep('search'); setConfirmation(null); setError(''); }}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="bg-blue-600 p-2 rounded-lg">
              <Plane className="size-5 text-white" />
            </div>
            <span className="text-xl font-semibold text-slate-900">World Plane, Inc.</span>
          </button>
        </div>
      </header>

      <main className="flex-1">

        {/* ── Error banner ───────────────────────────────────────────────── */}
        {error && (
          <div className="max-w-6xl mx-auto px-4 pt-4">
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            SEARCH — blue hero with floating white search card
        ══════════════════════════════════════════════════════════════════ */}
        {step === 'search' && (
          <div className="relative bg-gradient-to-br from-blue-600 to-blue-800 text-white overflow-hidden">
            {/* decorative plane silhouette */}
            <div className="absolute inset-0 flex items-center justify-end pr-20 pointer-events-none opacity-10">
              <Plane className="size-[400px] text-white rotate-12" />
            </div>

            <div className="max-w-6xl mx-auto px-4 py-14 relative">
              <h1 className="text-5xl font-light mb-10 max-w-xl leading-tight">
                Book Your Next Adventure
              </h1>

              {/* White search card */}
              <div className="bg-white rounded-2xl p-7 shadow-2xl text-slate-900">
                {/* Trip type toggle */}
                <div className="flex gap-3 mb-6">
                  {(['round_trip', 'one_way'] as TripType[]).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setForm({ ...form, tripType: type })}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                        form.tripType === type
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {type === 'round_trip' ? 'Round Trip' : 'One Way'}
                    </button>
                  ))}
                </div>

                <form onSubmit={submitSearch}>
                  <datalist id="airports">
                    {airports.map(a => (
                      <option key={a.code} value={a.code}>{a.displayName}</option>
                    ))}
                  </datalist>

                  {/* Main row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    <Field label="From" icon={MapPin}>
                      <input
                        list="airports"
                        className={inputCls}
                        placeholder="City or Airport"
                        value={form.departureAirport}
                        onChange={e => setForm({ ...form, departureAirport: e.target.value })}
                      />
                    </Field>

                    <Field label="To" icon={MapPin}>
                      <input
                        list="airports"
                        className={inputCls}
                        placeholder="City or Airport"
                        value={form.arrivalAirport}
                        onChange={e => setForm({ ...form, arrivalAirport: e.target.value })}
                      />
                    </Field>

                    <Field label="Depart" icon={CalendarDays}>
                      <input
                        type="date"
                        className={inputCls}
                        value={form.departureDate}
                        onChange={e => setForm({ ...form, departureDate: e.target.value })}
                      />
                    </Field>

                    {form.tripType === 'round_trip' ? (
                      <Field label="Return" icon={CalendarDays}>
                        <input
                          type="date"
                          className={inputCls}
                          value={form.returnDate}
                          onChange={e => setForm({ ...form, returnDate: e.target.value })}
                        />
                      </Field>
                    ) : (
                      <Field label="Sort by" icon={Search}>
                        <select
                          className={inputCls}
                          value={form.sortBy}
                          onChange={e => setForm({ ...form, sortBy: e.target.value })}
                        >
                          <option value="DepartureTime">Departure time</option>
                          <option value="ArrivalTime">Arrival time</option>
                          <option value="TravelTime">Total travel time</option>
                        </select>
                      </Field>
                    )}
                  </div>

                  {/* Time window row */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <Field label="Depart window start" icon={Clock}>
                      <input
                        type="time"
                        className={inputCls}
                        value={form.departureWindowStart}
                        onChange={e => setForm({ ...form, departureWindowStart: e.target.value })}
                      />
                    </Field>
                    <Field label="Depart window end" icon={Clock}>
                      <input
                        type="time"
                        className={inputCls}
                        value={form.departureWindowEnd}
                        onChange={e => setForm({ ...form, departureWindowEnd: e.target.value })}
                      />
                    </Field>
                    {form.tripType === 'round_trip' && <>
                      <Field label="Return window start" icon={Clock}>
                        <input
                          type="time"
                          className={inputCls}
                          value={form.returnWindowStart}
                          onChange={e => setForm({ ...form, returnWindowStart: e.target.value })}
                        />
                      </Field>
                      <Field label="Return window end" icon={Clock}>
                        <input
                          type="time"
                          className={inputCls}
                          value={form.returnWindowEnd}
                          onChange={e => setForm({ ...form, returnWindowEnd: e.target.value })}
                        />
                      </Field>
                    </>}
                  </div>

                  <button
                    type="submit"
                    className={`${btnBlue} px-8 py-3 text-base`}
                    disabled={loading}
                  >
                    {loading ? 'Searching…' : 'Search Flights'}
                    <ArrowRight className="size-5" />
                  </button>
                </form>

                <p className="mt-5 text-xs text-slate-400">
                  Demo data is dated around late 2022 – early 2023. Try ATL → LAX on 2023-01-02.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            RESULTS
        ══════════════════════════════════════════════════════════════════ */}
        {step === 'results' && (
          <div className="max-w-6xl mx-auto px-4 py-8">

            {/* Search summary bar */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div>
                  <div className="text-xl font-semibold text-slate-900">{form.departureAirport}</div>
                  <div className="text-sm text-slate-400">{form.departureDate}</div>
                </div>
                <ArrowRight className="size-5 text-slate-400" />
                <div>
                  <div className="text-xl font-semibold text-slate-900">{form.arrivalAirport}</div>
                  <div className="text-sm text-slate-400">
                    {form.tripType === 'round_trip' ? form.returnDate : form.departureDate}
                  </div>
                </div>
              </div>
              <div className="text-sm text-blue-600 font-medium">
                {form.tripType === 'round_trip' ? 'Round Trip' : 'One Way'}
              </div>
              <button className={btnOutline} onClick={() => setStep('search')}>
                Modify Search
              </button>
            </div>

            <FlightResultsSection
              title="Available Flights"
              list={outbound}
              selectedId={selectedOutbound?.itineraryId}
              onSelect={setSelectedOutbound}
            />

            {form.tripType === 'round_trip' && (
              <FlightResultsSection
                title="Select Return Flight"
                list={returns}
                selectedId={selectedReturn?.itineraryId}
                onSelect={setSelectedReturn}
              />
            )}

            <button
              className={`${btnBlue} mt-2`}
              onClick={goToSeats}
              disabled={
                loading ||
                !selectedOutbound ||
                (form.tripType === 'round_trip' && !selectedReturn)
              }
            >
              {loading ? 'Loading seats…' : 'Continue to seat reservation'}
              <ArrowRight className="size-4" />
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            SEATS
        ══════════════════════════════════════════════════════════════════ */}
        {step === 'seats' && (
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-light text-slate-900 mb-1">Reserve Seats</h1>
                <p className="text-sm text-slate-500">
                  Select one seat per flight leg. Seats are reserved in a transaction on confirm.
                </p>
              </div>
              <button className={btnOutline} onClick={() => setStep('results')}>← Back</button>
            </div>

            <div className="space-y-6">
              {legsToReserve.map(leg => (
                <div key={leg.flightKey} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="bg-blue-600 p-2 rounded-lg">
                      <Plane className="size-4 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{leg.flightNumber}</div>
                      <div className="text-sm text-slate-500">{leg.departCode} → {leg.arriveCode}</div>
                    </div>
                    {selectedSeats[leg.flightKey] && (
                      <span className="ml-auto text-sm text-blue-600 font-medium">
                        <Armchair className="inline size-4 mr-1" />
                        Seat {selectedSeats[leg.flightKey]} selected
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-8 gap-2 sm:grid-cols-10 md:grid-cols-12">
                    {(seatMap[leg.flightKey] ?? []).map(seat => (
                      <button
                        key={seat.seatNumber}
                        disabled={!seat.isAvailable}
                        onClick={() =>
                          setSelectedSeats({ ...selectedSeats, [leg.flightKey]: seat.seatNumber })
                        }
                        className={[
                          'rounded-md border py-2 text-xs font-medium transition',
                          seat.isAvailable
                            ? selectedSeats[leg.flightKey] === seat.seatNumber
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:bg-blue-50'
                            : 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-300 line-through',
                        ].join(' ')}
                      >
                        {seat.seatNumber}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button className={`${btnBlue} mt-6`} disabled={loading} onClick={submitReservation}>
              {loading ? 'Creating reservation…' : 'Confirm Reservation'}
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            CONFIRMATION
        ══════════════════════════════════════════════════════════════════ */}
        {step === 'confirm' && confirmation && (
          <div className="max-w-2xl mx-auto px-4 py-16 text-center">
            <div className="inline-flex items-center justify-center size-20 bg-green-100 rounded-full mb-5">
              <CheckCircle2 className="size-10 text-green-600" />
            </div>
            <h1 className="text-4xl font-light text-slate-900 mb-2">Booking Confirmed!</h1>
            <p className="text-slate-500 mb-8">Your flight has been successfully reserved.</p>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8">
              <p className="text-sm text-slate-500 mb-1">Booking Reference</p>
              <p className="text-4xl font-bold tracking-widest text-slate-900 tabular-nums">
                {confirmation.confirmationCode}
              </p>
              <p className="text-sm text-slate-500 mt-2">
                Save this reference number for your records.
              </p>
            </div>

            <p className="text-sm text-slate-400 mb-8 max-w-md mx-auto leading-relaxed">
              No personal passenger data or payment information was collected. This POC does not
              support modifying or deleting reservations after creation.
            </p>

            <button
              className={`${btnBlue} px-8 py-3 text-base`}
              onClick={() => { setStep('search'); setConfirmation(null); setError(''); }}
            >
              Book Another Flight
              <ArrowRight className="size-5" />
            </button>
          </div>
        )}

      </main>
    </div>
  );
}

// ─── Flight results section ───────────────────────────────────────────────────
function FlightResultsSection({
  title, list, selectedId, onSelect,
}: {
  title: string;
  list: Itinerary[];
  selectedId?: string;
  onSelect: (i: Itinerary) => void;
}) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-light text-slate-900 mb-1">{title}</h1>
      <p className="text-sm text-slate-500 mb-5">{list.length} flights found</p>

      {list.length === 0 && (
        <p className="text-sm text-slate-400">No itineraries found for these criteria.</p>
      )}

      <div className="space-y-4">
        {list.map(item => {
          const firstLeg = item.legs[0];
          const lastLeg = item.legs[item.legs.length - 1];
          const dep = fmtLocal(firstLeg.departLocalDateTime);
          const arr = fmtLocal(lastLeg.arriveLocalDateTime);
          const chosen = selectedId === item.itineraryId;

          return (
            <div
              key={item.itineraryId}
              className={`bg-white rounded-xl border shadow-sm transition-shadow hover:shadow-md ${
                chosen ? 'border-blue-500 ring-1 ring-blue-400' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-6 p-6">

                {/* Airline */}
                <div className="lg:w-32 flex items-center gap-2 flex-shrink-0">
                  <div className="bg-blue-600 p-2 rounded-lg">
                    <Plane className="size-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-slate-900">{firstLeg.airline}</div>
                    <div className="text-xs text-blue-600">{firstLeg.flightNumber}</div>
                  </div>
                </div>

                {/* Route timeline */}
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-6">
                    <div className="text-center">
                      <div className="text-3xl font-light text-slate-900">{dep.time}</div>
                      <div className="text-sm text-slate-600">{firstLeg.departCode}</div>
                      <div className="text-xs text-slate-400">{firstLeg.departCode} Airport</div>
                    </div>

                    <div className="flex-1 max-w-xs">
                      <div className="text-center text-sm text-slate-500 mb-2">
                        {minutes(item.totalTravelMinutes)}
                      </div>
                      <div className="relative">
                        <div className="border-t-2 border-slate-200" />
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
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          item.stops === 0
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {item.stops === 0
                            ? 'Non-stop'
                            : `${item.stops} stop${item.stops > 1 ? 's' : ''}`}
                        </span>
                      </div>
                    </div>

                    <div className="text-center">
                      <div className="text-3xl font-light text-slate-900">{arr.time}</div>
                      <div className="text-sm text-slate-600">{lastLeg.arriveCode}</div>
                      <div className="text-xs text-slate-400">{lastLeg.arriveCode} Airport</div>
                    </div>
                  </div>
                </div>

                {/* CTA */}
                <div className="lg:w-44 flex flex-col items-stretch gap-1.5">
                  <button
                    onClick={() => onSelect(item)}
                    className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                      chosen
                        ? 'bg-blue-700 text-white'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {chosen ? '✓ Selected' : 'Select Flight'}
                  </button>
                </div>
              </div>

              {/* Multi-leg breakdown */}
              {item.legs.length > 1 && (
                <div className="px-6 pb-4 pt-3 border-t border-slate-100 space-y-1">
                  {item.legs.map(leg => {
                    const d = fmtLocal(leg.departLocalDateTime);
                    const a = fmtLocal(leg.arriveLocalDateTime);
                    return (
                      <div key={leg.flightKey} className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{leg.flightNumber}</span>
                        <span>{leg.departCode} {d.time}</span>
                        <ArrowRight className="size-3" />
                        <span>{leg.arriveCode} {a.time}</span>
                        <span className="text-slate-400">
                          ({leg.departTimeZone} → {leg.arriveTimeZone})
                        </span>
                      </div>
                    );
                  })}
                  {item.totalLayoverMinutes > 0 && (
                    <div className="text-xs text-slate-400 mt-1">
                      Layover: {minutes(item.totalLayoverMinutes)}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
