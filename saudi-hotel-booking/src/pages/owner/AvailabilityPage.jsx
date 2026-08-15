import {
  BedDouble,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  Save,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import useAuth from "../../hooks/useAuth";
import { supabase } from "../../lib/supabase";

export default function AvailabilityPage() {
  const { user, profile } = useAuth();

  const [hotel, setHotel] = useState(null);
  const [rooms, setRooms] = useState([]);

  const [selectedRoomId, setSelectedRoomId] =
    useState("");

  const [month, setMonth] = useState(
    getCurrentMonth()
  );

  const [availability, setAvailability] =
    useState([]);

  const [bookings, setBookings] = useState([]);

  const [selectedDate, setSelectedDate] =
    useState(null);

  const [form, setForm] = useState({
    available_rooms: 0,
    is_closed: false,
    note: "",
  });

  const [loading, setLoading] = useState(true);
  const [calendarLoading, setCalendarLoading] =
    useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadHotel() {
      await Promise.resolve();

      if (!supabase || !user?.id) {
        if (!cancelled) {
          setError("Supabase is not connected.");
          setLoading(false);
        }

        return;
      }

      let result;

      if (profile?.hotel_id) {
        result = await supabase
          .from("hotels")
          .select(`
            id,
            owner_id,
            hotel_name,
            status,
            is_verified
          `)
          .eq("id", profile.hotel_id)
          .maybeSingle();

        if (result.error || !result.data) {
          result = await supabase
            .from("hotels")
            .select(`
              id,
              owner_id,
              hotel_name,
              status,
              is_verified
            `)
            .eq("owner_id", user.id)
            .order("created_at", {
              ascending: false,
            })
            .limit(1)
            .maybeSingle();
        }
      } else {
        result = await supabase
          .from("hotels")
          .select(`
            id,
            owner_id,
            hotel_name,
            status,
            is_verified
          `)
          .eq("owner_id", user.id)
          .order("created_at", {
            ascending: false,
          })
          .limit(1)
          .maybeSingle();
      }

      if (cancelled) {
        return;
      }

      if (result?.error) {
        setError(
          result.error.message ||
            "Unable to load hotel."
        );

        setLoading(false);
        return;
      }

      if (!result?.data) {
        setError(
          "No hotel is linked with this account."
        );

        setLoading(false);
        return;
      }

      const loadedHotel = result.data;

      const {
        data: roomData,
        error: roomError,
      } = await supabase
        .from("rooms")
        .select(`
          id,
          hotel_id,
          room_name,
          room_type,
          total_rooms,
          available_rooms,
          price_per_night,
          is_active
        `)
        .eq("hotel_id", loadedHotel.id)
        .order("room_name");

      if (cancelled) {
        return;
      }

      if (roomError) {
        setError(
          roomError.message ||
            "Unable to load rooms."
        );

        setLoading(false);
        return;
      }

      const loadedRooms = roomData || [];

      setHotel(loadedHotel);
      setRooms(loadedRooms);

      if (loadedRooms.length > 0) {
        setSelectedRoomId(
          loadedRooms[0].id
        );
      }

      setLoading(false);
    }

    void loadHotel();

    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    profile?.hotel_id,
  ]);

  useEffect(() => {
    let cancelled = false;

    async function loadCalendar() {
      await Promise.resolve();

      if (
        !supabase ||
        !selectedRoomId
      ) {
        if (!cancelled) {
          setCalendarLoading(false);
        }

        return;
      }

      setCalendarLoading(true);
      setError("");

      const monthStart =
        `${month}-01`;

      const nextMonthStart =
        getNextMonthStart(month);

      const [
        availabilityResult,
        bookingsResult,
      ] = await Promise.all([
        supabase
          .from("room_availability")
          .select(`
            id,
            hotel_id,
            room_id,
            availability_date,
            available_rooms,
            is_closed,
            note
          `)
          .eq(
            "room_id",
            selectedRoomId
          )
          .gte(
            "availability_date",
            monthStart
          )
          .lt(
            "availability_date",
            nextMonthStart
          ),

        supabase
          .from("bookings")
          .select(`
            id,
            room_id,
            check_in,
            check_out,
            rooms_booked,
            status
          `)
          .eq(
            "room_id",
            selectedRoomId
          )
          .neq(
            "status",
            "cancelled"
          )
          .lt(
            "check_in",
            nextMonthStart
          )
          .gt(
            "check_out",
            monthStart
          ),
      ]);

      if (cancelled) {
        return;
      }

      if (availabilityResult.error) {
        setError(
          availabilityResult.error.message ||
            "Unable to load availability."
        );
      } else {
        setAvailability(
          availabilityResult.data || []
        );
      }

      if (bookingsResult.error) {
        console.error(
          "Booking calendar error:",
          bookingsResult.error
        );

        setBookings([]);
      } else {
        setBookings(
          bookingsResult.data || []
        );
      }

      setCalendarLoading(false);
    }

    void loadCalendar();

    return () => {
      cancelled = true;
    };
  }, [
    selectedRoomId,
    month,
  ]);

  const selectedRoom =
    rooms.find(
      (room) =>
        room.id === selectedRoomId
    ) || null;

  const monthDays =
    useMemo(
      () =>
        createMonthCalendar(month),
      [month]
    );

  const availabilityMap =
    useMemo(() => {
      const map = {};

      for (const item of availability) {
        map[item.availability_date] =
          item;
      }

      return map;
    }, [availability]);

  function bookedRoomsForDate(date) {
    return bookings.reduce(
      (total, booking) => {
        const overlaps =
          booking.check_in <= date &&
          booking.check_out > date;

        if (!overlaps) {
          return total;
        }

        return (
          total +
          Number(
            booking.rooms_booked || 1
          )
        );
      },
      0
    );
  }

  function getDayData(date) {
    if (!selectedRoom) {
      return {
        inventory: 0,
        booked: 0,
        remaining: 0,
        closed: false,
      };
    }

    const override =
      availabilityMap[date];

    const closed =
      override?.is_closed === true;

    const inventory =
      override
        ? Number(
            override.available_rooms ||
              0
          )
        : Number(
            selectedRoom.available_rooms ??
              selectedRoom.total_rooms ??
              0
          );

    const booked =
      bookedRoomsForDate(date);

    return {
      inventory,
      booked,
      remaining: closed
        ? 0
        : Math.max(
            inventory - booked,
            0
          ),
      closed,
      note:
        override?.note || "",
      override,
    };
  }

  function openDate(date) {
    if (!selectedRoom) {
      return;
    }

    const data =
      getDayData(date);

    setSelectedDate(date);

    setForm({
      available_rooms:
        data.closed
          ? Number(
              selectedRoom.available_rooms ??
                selectedRoom.total_rooms ??
                0
            )
          : data.inventory,

      is_closed:
        data.closed,

      note:
        data.note || "",
    });

    setMessage("");
    setError("");
  }

  async function saveAvailability() {
    if (
      !hotel ||
      !selectedRoom ||
      !selectedDate
    ) {
      return;
    }

    const totalRooms =
      Number(
        selectedRoom.total_rooms || 0
      );

    const availableRooms =
      Number(
        form.available_rooms || 0
      );

    if (
      availableRooms < 0 ||
      availableRooms > totalRooms
    ) {
      setError(
        `Available rooms must be between 0 and ${totalRooms}.`
      );

      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      hotel_id: hotel.id,
      room_id: selectedRoom.id,

      availability_date:
        selectedDate,

      available_rooms:
        form.is_closed
          ? 0
          : availableRooms,

      is_closed:
        form.is_closed,

      note:
        form.note.trim() ||
        null,
    };

    const {
      data,
      error: saveError,
    } = await supabase
      .from("room_availability")
      .upsert(
        payload,
        {
          onConflict:
            "room_id,availability_date",
        }
      )
      .select()
      .single();

    if (saveError) {
      console.error(
        "Availability save error:",
        saveError
      );

      setError(
        saveError.message ||
          "Unable to save availability."
      );

      setSaving(false);
      return;
    }

    setAvailability(
      (current) => {
        const exists =
          current.some(
            (item) =>
              item.id === data.id
          );

        if (exists) {
          return current.map(
            (item) =>
              item.id === data.id
                ? data
                : item
          );
        }

        return [
          ...current,
          data,
        ];
      }
    );

    setMessage(
      `Availability saved for ${formatDisplayDate(
        selectedDate
      )}.`
    );

    setSaving(false);
    setSelectedDate(null);
  }

  async function resetDate() {
    if (
      !selectedRoom ||
      !selectedDate
    ) {
      return;
    }

    const existing =
      availabilityMap[
        selectedDate
      ];

    if (!existing) {
      setSelectedDate(null);
      return;
    }

    const confirmed =
      window.confirm(
        "Remove custom availability for this date and use the room default?"
      );

    if (!confirmed) {
      return;
    }

    setSaving(true);
    setError("");

    const {
      error: deleteError,
    } = await supabase
      .from("room_availability")
      .delete()
      .eq(
        "id",
        existing.id
      );

    if (deleteError) {
      setError(
        deleteError.message ||
          "Unable to reset date."
      );

      setSaving(false);
      return;
    }

    setAvailability(
      (current) =>
        current.filter(
          (item) =>
            item.id !==
            existing.id
        )
    );

    setSelectedDate(null);

    setMessage(
      "Custom availability removed."
    );

    setSaving(false);
  }

  function changeMonth(amount) {
    const [
      year,
      monthNumber,
    ] = month
      .split("-")
      .map(Number);

    const date =
      new Date(
        year,
        monthNumber - 1 + amount,
        1
      );

    setMonth(
      `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`
    );

    setSelectedDate(null);
    setMessage("");
  }

  if (loading) {
    return (
      <DashboardLayout type="owner">
        <div className="flex min-h-[70vh] items-center justify-center">
          <Loader2
            size={38}
            className="animate-spin"
            style={{
              color:
                "var(--primary)",
            }}
          />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="owner">
      <div className="mx-auto max-w-7xl pb-12">

        <div>
          <p
            className="text-sm font-black uppercase tracking-[0.14em]"
            style={{
              color:
                "var(--primary)",
            }}
          >
            Hotel Management
          </p>

          <h1 className="mt-2 text-3xl font-black text-gray-900">
            Availability Calendar
          </h1>

          <p className="mt-2 text-sm font-medium text-gray-500">
            Control daily room inventory and close dates when rooms are unavailable.
          </p>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
            {message}
          </div>
        )}

        {rooms.length === 0 ? (
          <div className="mt-7 rounded-[28px] border border-gray-100 bg-white p-10 text-center shadow-sm">

            <BedDouble
              size={40}
              className="mx-auto text-gray-300"
            />

            <h2 className="mt-4 text-lg font-black text-gray-800">
              No rooms available
            </h2>

            <p className="mt-2 text-sm font-medium text-gray-400">
              Create a room first before managing availability.
            </p>

          </div>
        ) : (
          <>
            <section className="mt-7 rounded-[28px] border border-gray-100 bg-white p-5 shadow-sm sm:p-6">

              <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">

                <div>
                  <label className="text-xs font-black uppercase tracking-wider text-gray-400">
                    Select Room
                  </label>

                  <select
                    value={
                      selectedRoomId
                    }
                    onChange={(event) => {
                      setSelectedRoomId(
                        event.target.value
                      );

                      setSelectedDate(
                        null
                      );
                    }}
                    className="form-input mt-2"
                  >
                    {rooms.map(
                      (room) => (
                        <option
                          key={room.id}
                          value={room.id}
                        >
                          {room.room_name} — {room.room_type}
                        </option>
                      )
                    )}
                  </select>
                </div>

                {selectedRoom && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

                    <MiniStat
                      label="Total"
                      value={
                        selectedRoom.total_rooms
                      }
                    />

                    <MiniStat
                      label="Default"
                      value={
                        selectedRoom.available_rooms
                      }
                    />

                    <MiniStat
                      label="Price"
                      value={`SAR ${Number(
                        selectedRoom.price_per_night ||
                          0
                      ).toLocaleString()}`}
                    />

                  </div>
                )}

              </div>
            </section>

            <section className="mt-6 overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-sm">

              <div className="flex items-center justify-between border-b border-gray-100 p-5 sm:p-6">

                <button
                  type="button"
                  onClick={() =>
                    changeMonth(-1)
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
                >
                  <ChevronLeft
                    size={20}
                  />
                </button>

                <div className="text-center">

                  <div className="flex items-center justify-center gap-2">
                    <CalendarDays
                      size={19}
                      style={{
                        color:
                          "var(--primary)",
                      }}
                    />

                    <h2 className="text-lg font-black text-gray-900">
                      {formatMonth(
                        month
                      )}
                    </h2>
                  </div>

                  <p className="mt-1 text-xs font-bold text-gray-400">
                    Click any date to edit
                  </p>

                  {/* Direct Date Editor */}
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <input
                      type="date"
                      value=""
                      onChange={(event) => {
                        const value = event.target.value;

                        if (value) {
                          openDate(value);
                        }
                      }}
                      className="form-input max-w-[190px]"
                    />
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    changeMonth(1)
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
                >
                  <ChevronRight
                    size={20}
                  />
                </button>

              </div>

              <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50">

                {[
                  "Sun",
                  "Mon",
                  "Tue",
                  "Wed",
                  "Thu",
                  "Fri",
                  "Sat",
                ].map(
                  (day) => (
                    <div
                      key={day}
                      className="px-1 py-3 text-center text-[10px] font-black uppercase text-gray-400 sm:text-xs"
                    >
                      {day}
                    </div>
                  )
                )}

              </div>

              {calendarLoading ? (
                <div className="flex min-h-[420px] items-center justify-center">

                  <Loader2
                    size={32}
                    className="animate-spin"
                    style={{
                      color:
                        "var(--primary)",
                    }}
                  />

                </div>
              ) : (
                <div className="grid grid-cols-7">

                  {monthDays.map(
                    (day, index) => {

                      if (!day) {
                        return (
                          <div
                            key={`empty-${index}`}
                            className="min-h-28 border-b border-r border-gray-100 bg-gray-50/40"
                          />
                        );
                      }

                      const data =
                        getDayData(
                          day.date
                        );

                      return (
                        <button
                          type="button"
                          key={
                            day.date
                          }
                          onClick={() =>
                            openDate(
                              day.date
                            )
                          }
                          className={`relative z-10 min-h-28 cursor-pointer border-b border-r border-gray-100 p-2 text-left transition hover:bg-gray-50 sm:min-h-36 sm:p-3 ${
                            data.closed
                              ? "bg-red-50/60"
                              : ""
                          }`}
                        >

                          <div className="flex items-center justify-between">

                            <span className="text-sm font-black text-gray-800">
                              {day.day}
                            </span>

                            {data.closed && (
                              <Lock
                                size={13}
                                className="text-red-500"
                              />
                            )}

                          </div>

                          {data.closed ? (
                            <div className="mt-4">

                              <p className="text-[10px] font-black uppercase text-red-600 sm:text-xs">
                                Closed
                              </p>

                            </div>
                          ) : (
                            <div className="mt-3 space-y-1">

                              <p className="text-[10px] font-bold text-gray-400 sm:text-xs">
                                Available
                              </p>

                              <p className="text-lg font-black text-emerald-600">
                                {
                                  data.remaining
                                }
                              </p>

                              {data.booked >
                                0 && (
                                <p className="text-[9px] font-bold text-gray-400 sm:text-[11px]">
                                  {data.booked} booked
                                </p>
                              )}

                            </div>
                          )}

                          {data.override && (
                            <div
                              className="mt-2 h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor:
                                  "var(--primary)",
                              }}
                            />
                          )}

                        </button>
                      );
                    }
                  )}

                </div>
              )}

            </section>
          </>
        )}

        {selectedDate &&
          selectedRoom && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">

            <div className="relative z-[10000] w-full max-w-lg rounded-[28px] bg-white p-6 shadow-2xl">

              <div className="flex items-start justify-between gap-4">

                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-gray-400">
                    Edit Availability
                  </p>

                  <h2 className="mt-2 text-xl font-black text-gray-900">
                    {formatDisplayDate(
                      selectedDate
                    )}
                  </h2>

                  <p className="mt-1 text-sm font-semibold text-gray-500">
                    {selectedRoom.room_name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedDate(
                      null
                    )
                  }
                  className="rounded-xl bg-gray-100 px-3 py-2 text-sm font-black text-gray-500"
                >
                  X
                </button>

              </div>

              <div className="mt-6">

                <label className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Available Rooms
                </label>

                <input
                  type="number"
                  min="0"
                  max={
                    selectedRoom.total_rooms
                  }
                  disabled={
                    form.is_closed
                  }
                  value={
                    form.available_rooms
                  }
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,

                        available_rooms:
                          event.target.value,
                      })
                    )
                  }
                  className="form-input mt-2"
                />

                <p className="mt-2 text-xs font-semibold text-gray-400">
                  Maximum {selectedRoom.total_rooms} rooms
                </p>

              </div>

                            <button
                type="button"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    is_closed: !current.is_closed,
                  }))
                }
                className={`mt-5 flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                  form.is_closed
                    ? "border-red-200 bg-red-50"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div>
                  <p className="font-black text-gray-800">
                    Close this date
                  </p>

                  <p className="mt-1 text-xs font-semibold text-gray-400">
                    Customers will not be able to book this room.
                  </p>
                </div>

                <span
                  className={`rounded-full px-4 py-2 text-xs font-black ${
                    form.is_closed
                      ? "bg-red-600 text-white"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {form.is_closed ? "ON" : "OFF"}
                </span>
              </button>

              <div className="mt-5">

                <label className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Note
                </label>

                <textarea
                  rows={3}
                  value={form.note}
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,

                        note:
                          event.target.value,
                      })
                    )
                  }
                  placeholder="Example: Maintenance, private booking..."
                  className="form-input mt-2 resize-none"
                />

              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3">

                {availabilityMap[
                  selectedDate
                ] && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={
                      resetDate
                    }
                    className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-extrabold text-gray-600"
                  >
                    Reset Default
                  </button>
                )}

                <button
                  type="button"
                  disabled={saving}
                  onClick={
                    saveAvailability
                  }
                  className="primary-btn"
                >

                  {saving ? (
                    <Loader2
                      size={17}
                      className="mr-2 animate-spin"
                    />
                  ) : (
                    <Save
                      size={17}
                      className="mr-2"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : "Save Availability"}

                </button>

              </div>

            </div>

          </div>
        )}

      </div>
    </DashboardLayout>
  );
}

function MiniStat({
  label,
  value,
}) {
  return (
    <div className="rounded-2xl bg-gray-50 px-4 py-3 text-center">

      <p className="text-[10px] font-black uppercase text-gray-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-black text-gray-800">
        {value}
      </p>

    </div>
  );
}

function getCurrentMonth() {
  const date = new Date();

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
}

function getNextMonthStart(
  month
) {
  const [year, monthNumber] =
    month
      .split("-")
      .map(Number);

  const date =
    new Date(
      year,
      monthNumber,
      1
    );

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-01`;
}

function createMonthCalendar(
  month
) {
  const [year, monthNumber] =
    month
      .split("-")
      .map(Number);

  const firstDate =
    new Date(
      year,
      monthNumber - 1,
      1
    );

  const daysInMonth =
    new Date(
      year,
      monthNumber,
      0
    ).getDate();

  const result =
    Array(
      firstDate.getDay()
    ).fill(null);

  for (
    let day = 1;
    day <= daysInMonth;
    day += 1
  ) {
    result.push({
      day,

      date: `${year}-${String(
        monthNumber
      ).padStart(
        2,
        "0"
      )}-${String(day).padStart(
        2,
        "0"
      )}`,
    });
  }

  while (
    result.length % 7 !== 0
  ) {
    result.push(null);
  }

  return result;
}

function formatMonth(month) {
  const [year, monthNumber] =
    month
      .split("-")
      .map(Number);

  return new Intl.DateTimeFormat(
    "en-US",
    {
      month: "long",
      year: "numeric",
    }
  ).format(
    new Date(
      year,
      monthNumber - 1,
      1
    )
  );
}

function formatDisplayDate(
  date
) {
  return new Intl.DateTimeFormat(
    "en-US",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  ).format(
    new Date(
      `${date}T12:00:00`
    )
  );
}



