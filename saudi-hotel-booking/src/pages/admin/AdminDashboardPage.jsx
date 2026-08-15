
import {
  Bell,
  Building2,
  CheckCircle2,
  Clock3,
  Eye,
  Hotel,
  Info,
  Loader2,
  MapPin,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import useAuth from "../../hooks/useAuth";
import { supabase } from "../../lib/supabase";

const STATUS_FILTERS = [
  {
    value: "all",
    label: "All Hotels",
  },
  {
    value: "pending",
    label: "Pending",
  },
  {
    value: "approved",
    label: "Approved",
  },
  {
    value: "active",
    label: "Active",
  },
  {
    value: "additional_info_required",
    label: "Need Info",
  },
  {
    value: "rejected",
    label: "Rejected",
  },
  {
    value: "suspended",
    label: "Suspended",
  },
];

const EMPTY_EDIT_FORM = {
  hotel_name: "",
  business_name: "",
  email: "",
  phone: "",
  hotel_address: "",
  city: "",
  country: "",
  google_maps_url: "",
  description: "",
  number_of_rooms: "",
  category: "",
};

const EMPTY_BOOKING_STATS = {
  total: 0,
  pending: 0,
  confirmed: 0,
  checkedOut: 0,
  cancelled: 0,
  guests: 0,
  paidRevenue: 0,
  cleaningEligible: 0,
};

export default function AdminDashboardPage() {
  const { user } = useAuth();

  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedHotel, setSelectedHotel] = useState(null);
  const [bookingStats, setBookingStats] = useState(EMPTY_BOOKING_STATS);
  const [bookingStatsLoading, setBookingStatsLoading] = useState(false);
  const [bookingStatsError, setBookingStatsError] = useState("");

  const [editingHotel, setEditingHotel] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM);
  const [savingEdit, setSavingEdit] = useState(false);

  const [notifyingHotel, setNotifyingHotel] = useState(null);
  const [notificationForm, setNotificationForm] = useState({
    title: "",
    message: "",
  });
  const [sendingNotification, setSendingNotification] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const loadHotels = useCallback(async () => {
    if (!supabase) {
      setError("Supabase is not connected.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const {
      data,
      error: loadError,
    } = await supabase
      .from("hotels")
      .select(`
        id,
        owner_id,
        hotel_name,
        business_name,
        email,
        phone,
        hotel_address,
        city,
        country,
        google_maps_url,
        description,
        number_of_rooms,
        category,
        logo_url,
        cover_image_url,
        status,
        is_verified,
        rejection_reason,
        requested_changes,
        submitted_at,
        approved_at,
        approved_by,
        created_at,
        updated_at
      `)
      .order("created_at", {
        ascending: false,
      });

    if (loadError) {
      console.error(
        "Admin hotels load error:",
        loadError
      );

      setError(
        loadError.message ||
          "Unable to load hotels."
      );

      setLoading(false);
      return;
    }

    setHotels(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!supabase) {
      Promise.resolve().then(() => {
        if (cancelled) return;

        setError("Supabase is not connected.");
        setLoading(false);
      });

      return () => {
        cancelled = true;
      };
    }

    supabase
      .from("hotels")
      .select(`
        id,
        owner_id,
        hotel_name,
        business_name,
        email,
        phone,
        hotel_address,
        city,
        country,
        google_maps_url,
        description,
        number_of_rooms,
        category,
        logo_url,
        cover_image_url,
        status,
        is_verified,
        rejection_reason,
        requested_changes,
        submitted_at,
        approved_at,
        approved_by,
        created_at,
        updated_at
      `)
      .order("created_at", {
        ascending: false,
      })
      .then(({ data, error: loadError }) => {
        if (cancelled) return;

        if (loadError) {
          console.error(
            "Admin hotels load error:",
            loadError
          );

          setError(
            loadError.message ||
              "Unable to load hotels."
          );
        } else {
          setHotels(data || []);
          setError("");
        }

        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    return {
      total: hotels.length,

      pending: hotels.filter(
        (hotel) =>
          hotel.status === "pending"
      ).length,

      approved: hotels.filter(
        (hotel) =>
          hotel.status === "approved"
      ).length,

      active: hotels.filter(
        (hotel) =>
          hotel.status === "active"
      ).length,

      rejected: hotels.filter(
        (hotel) =>
          hotel.status === "rejected"
      ).length,

      suspended: hotels.filter(
        (hotel) =>
          hotel.status === "suspended"
      ).length,
    };
  }, [hotels]);

  const filteredHotels = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    return hotels.filter((hotel) => {
      const matchesStatus =
        statusFilter === "all" ||
        hotel.status === statusFilter;

      const searchableText = [
        hotel.hotel_name,
        hotel.business_name,
        hotel.email,
        hotel.phone,
        hotel.city,
        hotel.country,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query ||
        searchableText.includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [
    hotels,
    statusFilter,
    search,
  ]);

  async function updateHotelStatus(
    hotel,
    newStatus
  ) {
    if (!supabase || !user) {
      return;
    }

    let rejectionReason = null;
    let requestedChanges = null;

    if (newStatus === "rejected") {
      rejectionReason = window.prompt(
        "Enter rejection reason:"
      );

      if (rejectionReason === null) {
        return;
      }

      if (!rejectionReason.trim()) {
        setError(
          "Rejection reason is required."
        );
        return;
      }
    }

    if (
      newStatus ===
      "additional_info_required"
    ) {
      requestedChanges = window.prompt(
        "What additional information is required?"
      );

      if (requestedChanges === null) {
        return;
      }

      if (!requestedChanges.trim()) {
        setError(
          "Please enter required information."
        );
        return;
      }
    }

    if (newStatus === "suspended") {
      const confirmed = window.confirm(
        `Suspend ${hotel.hotel_name}?`
      );

      if (!confirmed) {
        return;
      }
    }

    if (
      newStatus === "active" &&
      hotel.status === "suspended"
    ) {
      const confirmed = window.confirm(
        `Reactivate ${hotel.hotel_name}?`
      );

      if (!confirmed) {
        return;
      }
    }

    setActionLoading(hotel.id);
    setError("");
    setMessage("");

    const updatePayload = {
      status: newStatus,
    };

    if (newStatus === "approved") {
      updatePayload.is_verified = true;

      updatePayload.approved_at =
        new Date().toISOString();

      updatePayload.approved_by =
        user.id;

      updatePayload.rejection_reason =
        null;

      updatePayload.requested_changes =
        null;
    }

    if (newStatus === "active") {
      updatePayload.is_verified = true;

      updatePayload.rejection_reason =
        null;

      updatePayload.requested_changes =
        null;

      if (!hotel.approved_at) {
        updatePayload.approved_at =
          new Date().toISOString();

        updatePayload.approved_by =
          user.id;
      }
    }

    if (newStatus === "rejected") {
      updatePayload.is_verified = false;

      updatePayload.rejection_reason =
        rejectionReason.trim();

      updatePayload.requested_changes =
        null;
    }

    if (
      newStatus ===
      "additional_info_required"
    ) {
      updatePayload.is_verified = false;

      updatePayload.requested_changes =
        requestedChanges.trim();

      updatePayload.rejection_reason =
        null;
    }

    if (newStatus === "suspended") {
      updatePayload.is_verified = false;
    }

    const {
      data,
      error: updateError,
    } = await supabase
      .from("hotels")
      .update(updatePayload)
      .eq("id", hotel.id)
      .select(`
        id,
        owner_id,
        hotel_name,
        business_name,
        email,
        phone,
        hotel_address,
        city,
        country,
        google_maps_url,
        description,
        number_of_rooms,
        category,
        logo_url,
        cover_image_url,
        status,
        is_verified,
        rejection_reason,
        requested_changes,
        submitted_at,
        approved_at,
        approved_by,
        created_at,
        updated_at
      `)
      .single();

    if (updateError) {
      console.error(
        "Hotel status update error:",
        updateError
      );

      setError(
        updateError.message ||
          "Unable to update hotel."
      );

      setActionLoading(null);
      return;
    }

    setHotels((current) =>
      current.map((item) =>
        item.id === data.id
          ? data
          : item
      )
    );

    if (
      selectedHotel?.id === data.id
    ) {
      setSelectedHotel(data);
    }

    /*
     * Send hotel status email to owner.
     * Status update remains successful even
     * when email sending fails.
     */
    try {
      const {
        error: emailError,
      } =
        await supabase.functions.invoke(
          "send-hotel-status-email",
          {
            body: {
              hotelId: data.id,
              mode: "status",
            },
          }
        );

      if (emailError) {
        console.error(
          "Hotel status email error:",
          emailError
        );
      }
    } catch (emailError) {
      console.error(
        "Hotel status email error:",
        emailError
      );
    }

    setMessage(
      `${data.hotel_name} changed to ${formatStatus(
        data.status
      )}.`
    );

    setActionLoading(null);
  }

  async function openHotelDetails(hotel) {
    setSelectedHotel(hotel);
    setBookingStats(EMPTY_BOOKING_STATS);
    setBookingStatsError("");

    if (!supabase || !hotel?.id) {
      return;
    }

    setBookingStatsLoading(true);

    const [
      bookingsResult,
      cleaningResult,
    ] = await Promise.all([
      supabase
        .from("bookings")
        .select(`
          id,
          status,
          payment_status,
          guests,
          total_amount
        `)
        .eq("hotel_id", hotel.id),

      supabase
        .from("cleaning_requests")
        .select(`
          id,
          booking_id,
          status
        `)
        .eq("hotel_id", hotel.id),
    ]);

    if (bookingsResult.error) {
      console.error(
        "Admin booking stats error:",
        bookingsResult.error
      );

      setBookingStatsError(
        bookingsResult.error.message ||
          "Unable to load booking statistics."
      );
      setBookingStatsLoading(false);
      return;
    }

    if (cleaningResult.error) {
      console.error(
        "Admin cleaning eligibility error:",
        cleaningResult.error
      );

      setBookingStatsError(
        cleaningResult.error.message ||
          "Unable to load cleaning eligibility."
      );
      setBookingStatsLoading(false);
      return;
    }

    const rows =
      bookingsResult.data || [];

    const requestedBookingIds =
      new Set(
        (cleaningResult.data || [])
          .map(
            (request) =>
              request.booking_id
          )
          .filter(Boolean)
      );

    const nextStats = rows.reduce(
      (stats, booking) => {
        stats.total += 1;

        const status =
          booking.status || "";

        if (status === "pending") {
          stats.pending += 1;
        }

        if (status === "confirmed") {
          stats.confirmed += 1;
        }

        if (
          status === "checked_out" ||
          status === "completed"
        ) {
          stats.checkedOut += 1;
        }

        if (status === "cancelled") {
          stats.cancelled += 1;
        }

        if (status !== "cancelled") {
          stats.guests += Number(
            booking.guests || 0
          );
        }

        if (
          booking.payment_status === "paid" &&
          status !== "cancelled"
        ) {
          stats.paidRevenue += Number(
            booking.total_amount || 0
          );
        }

        if (
          status === "checked_out" &&
          booking.payment_status === "paid" &&
          !requestedBookingIds.has(
            booking.id
          )
        ) {
          stats.cleaningEligible += 1;
        }

        return stats;
      },
      { ...EMPTY_BOOKING_STATS }
    );

    setBookingStats(nextStats);
    setBookingStatsLoading(false);
  }

  function closeHotelDetails() {
    setSelectedHotel(null);
    setBookingStats(EMPTY_BOOKING_STATS);
    setBookingStatsError("");
    setBookingStatsLoading(false);
  }

  async function toggleHotelVerification(hotel) {
    if (!supabase || !hotel?.id) {
      return;
    }

    setActionLoading(hotel.id);
    setError("");
    setMessage("");

    const nextVerified =
      !hotel.is_verified;

    const {
      data,
      error: verifyError,
    } = await supabase
      .from("hotels")
      .update({
        is_verified:
          nextVerified,
      })
      .eq("id", hotel.id)
      .select(`
        id,
        owner_id,
        hotel_name,
        business_name,
        email,
        phone,
        hotel_address,
        city,
        country,
        google_maps_url,
        description,
        number_of_rooms,
        category,
        logo_url,
        cover_image_url,
        status,
        is_verified,
        rejection_reason,
        requested_changes,
        submitted_at,
        approved_at,
        approved_by,
        created_at,
        updated_at
      `)
      .single();

    if (verifyError) {
      console.error(
        "Hotel verification error:",
        verifyError
      );

      setError(
        verifyError.message ||
          "Unable to update hotel verification."
      );

      setActionLoading(null);
      return;
    }

    setHotels((current) =>
      current.map((item) =>
        item.id === data.id
          ? data
          : item
      )
    );

    if (
      selectedHotel?.id === data.id
    ) {
      setSelectedHotel(data);
    }

    setMessage(
      nextVerified
        ? `${data.hotel_name} verified successfully.`
        : `${data.hotel_name} verification removed.`
    );

    setActionLoading(null);
  }

  function openEditHotel(hotel) {
    setEditingHotel(hotel);

    setEditForm({
      hotel_name:
        hotel.hotel_name || "",

      business_name:
        hotel.business_name || "",

      email:
        hotel.email || "",

      phone:
        hotel.phone || "",

      hotel_address:
        hotel.hotel_address || "",

      city:
        hotel.city || "",

      country:
        hotel.country || "",

      google_maps_url:
        hotel.google_maps_url || "",

      description:
        hotel.description || "",

      number_of_rooms:
        hotel.number_of_rooms || "",

      category:
        hotel.category || "",
    });

    setError("");
    setMessage("");
  }

  function handleEditChange(event) {
    const {
      name,
      value,
    } = event.target;

    setEditForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function saveHotelEdit(event) {
    event.preventDefault();

    if (
      !supabase ||
      !editingHotel
    ) {
      return;
    }

    if (!editForm.hotel_name.trim()) {
      setError(
        "Hotel name is required."
      );
      return;
    }

    if (!editForm.email.trim()) {
      setError(
        "Hotel email is required."
      );
      return;
    }

    const roomCount = Number(
      editForm.number_of_rooms
    );

    if (
      !Number.isInteger(roomCount) ||
      roomCount < 1
    ) {
      setError(
        "Number of rooms must be at least 1."
      );
      return;
    }

    setSavingEdit(true);
    setError("");
    setMessage("");

    const payload = {
      hotel_name:
        editForm.hotel_name.trim(),

      name:
        editForm.hotel_name.trim(),

      business_name:
        editForm.business_name.trim(),

      owner_name:
        editForm.business_name.trim(),

      email:
        editForm.email.trim(),

      owner_email:
        editForm.email.trim(),

      phone:
        editForm.phone.trim(),

      owner_phone:
        editForm.phone.trim(),

      hotel_address:
        editForm.hotel_address.trim(),

      address:
        editForm.hotel_address.trim(),

      city:
        editForm.city.trim(),

      country:
        editForm.country.trim(),

      google_maps_url:
        editForm.google_maps_url.trim() ||
        null,

      description:
        editForm.description.trim(),

      number_of_rooms:
        roomCount,

      room_count:
        roomCount,

      category:
        editForm.category.trim(),
    };

    const {
      data,
      error: updateError,
    } = await supabase
      .from("hotels")
      .update(payload)
      .eq("id", editingHotel.id)
      .select(`
        id,
        owner_id,
        hotel_name,
        business_name,
        email,
        phone,
        hotel_address,
        city,
        country,
        google_maps_url,
        description,
        number_of_rooms,
        category,
        logo_url,
        cover_image_url,
        status,
        is_verified,
        rejection_reason,
        requested_changes,
        submitted_at,
        approved_at,
        approved_by,
        created_at,
        updated_at
      `)
      .single();

    if (updateError) {
      console.error(
        "Admin hotel edit error:",
        updateError
      );

      setError(
        updateError.message ||
          "Unable to update hotel details."
      );

      setSavingEdit(false);
      return;
    }

    setHotels((current) =>
      current.map((hotel) =>
        hotel.id === data.id
          ? data
          : hotel
      )
    );

    if (
      selectedHotel?.id === data.id
    ) {
      setSelectedHotel(data);
    }

    setEditingHotel(null);
    setSavingEdit(false);

    setMessage(
      `${data.hotel_name} details updated successfully.`
    );
  }

  function openNotification(hotel) {
    setNotifyingHotel(hotel);
    setNotificationForm({
      title: "",
      message: "",
    });
    setError("");
    setMessage("");
  }

  function closeNotification() {
    if (sendingNotification) {
      return;
    }

    setNotifyingHotel(null);
    setNotificationForm({
      title: "",
      message: "",
    });
  }

  function handleNotificationChange(event) {
    const {
      name,
      value,
    } = event.target;

    setNotificationForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function sendHotelNotification(event) {
    event.preventDefault();

    if (
      !supabase ||
      !notifyingHotel
    ) {
      return;
    }

    const title =
      notificationForm.title.trim();

    const notificationMessage =
      notificationForm.message.trim();

    if (!title) {
      setError(
        "Notification title is required."
      );
      return;
    }

    if (!notificationMessage) {
      setError(
        "Notification message is required."
      );
      return;
    }

    setSendingNotification(true);
    setError("");
    setMessage("");

    const {
      error: notificationError,
    } = await supabase.rpc(
      "admin_send_hotel_notification",
      {
        p_hotel_id:
          notifyingHotel.id,
        p_title:
          title,
        p_message:
          notificationMessage,
      }
    );

    if (notificationError) {
      console.error(
        "Admin notification error:",
        notificationError
      );

      setError(
        notificationError.message ||
          "Unable to send notification."
      );
      setSendingNotification(false);
      return;
    }

    let emailSent = true;

    try {
      const {
        error: emailError,
      } =
        await supabase.functions.invoke(
          "send-hotel-status-email",
          {
            body: {
              hotelId:
                notifyingHotel.id,
              mode: "custom",
              subject: title,
              message:
                notificationMessage,
            },
          }
        );

      if (emailError) {
        emailSent = false;
        console.error(
          "Admin custom email error:",
          emailError
        );
      }
    } catch (emailError) {
      emailSent = false;
      console.error(
        "Admin custom email error:",
        emailError
      );
    }

    const hotelName =
      notifyingHotel.hotel_name ||
      "Hotel";

    setNotifyingHotel(null);
    setNotificationForm({
      title: "",
      message: "",
    });
    setSendingNotification(false);

    setMessage(
      emailSent
        ? `Notification and email sent to ${hotelName}.`
        : `Notification sent to ${hotelName}. Email could not be sent.`
    );
  }

  return (
    <DashboardLayout type="admin">

      <div className="mx-auto max-w-[1500px] pb-12">

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">

          <div>

            <p
              className="text-sm font-black uppercase tracking-[0.14em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Platform Administration
            </p>

            <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900 lg:text-4xl">
              Hotel Management
            </h1>

            <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-gray-500">
              Review applications, approve hotels,
              request information, suspend properties
              and reactivate listings.
            </p>

          </div>

                    <button
            type="button"
            onClick={() => {
              window.location.href = "/admin/add-hotel";
            }}
            className="primary-btn self-start"
          >
            + Add Hotel
          </button>

          <button
            type="button"
            onClick={loadHotels}
            disabled={loading}
            className="flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh
          </button>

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

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-6">

          <StatCard
            title="Total"
            value={stats.total}
            icon={Hotel}
          />

          <StatCard
            title="Pending"
            value={stats.pending}
            icon={Clock3}
          />

          <StatCard
            title="Approved"
            value={stats.approved}
            icon={CheckCircle2}
          />

          <StatCard
            title="Active"
            value={stats.active}
            icon={Building2}
          />

          <StatCard
            title="Rejected"
            value={stats.rejected}
            icon={XCircle}
          />

          <StatCard
            title="Suspended"
            value={stats.suspended}
            icon={ShieldAlert}
          />

        </div>

        <section className="mt-7 overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-sm">

          <div className="border-b border-gray-100 p-6">

            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">

              <div>

                <h2 className="text-xl font-black text-gray-900">
                  Hotels
                </h2>

                <p className="mt-1 text-sm font-medium text-gray-400">
                  {filteredHotels.length} hotel(s) shown
                </p>

              </div>

              <div className="relative w-full xl:w-80">

                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value
                    )
                  }
                  placeholder="Search hotel, owner, city..."
                  className="form-input pl-11"
                />

              </div>

            </div>

            <div className="mt-5 flex flex-wrap gap-2">

              {STATUS_FILTERS.map(
                (item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() =>
                      setStatusFilter(
                        item.value
                      )
                    }
                    className={`rounded-xl px-4 py-2.5 text-xs font-black transition ${
                      statusFilter ===
                      item.value
                        ? "text-white"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                    style={
                      statusFilter ===
                      item.value
                        ? {
                            backgroundColor:
                              "var(--primary)",
                          }
                        : undefined
                    }
                  >
                    {item.label}
                  </button>
                )
              )}

            </div>

          </div>

          {loading ? (
            <div className="flex min-h-[350px] items-center justify-center">

              <div className="text-center">

                <Loader2
                  size={36}
                  className="mx-auto animate-spin"
                  style={{
                    color:
                      "var(--primary)",
                  }}
                />

                <p className="mt-4 text-sm font-bold text-gray-400">
                  Loading hotels...
                </p>

              </div>

            </div>
          ) : filteredHotels.length ===
            0 ? (
            <div className="flex min-h-[320px] items-center justify-center p-8">

              <div className="text-center">

                <Building2
                  size={44}
                  className="mx-auto text-gray-300"
                />

                <h3 className="mt-4 text-lg font-black text-gray-800">
                  No hotels found
                </h3>

                <p className="mt-2 text-sm font-medium text-gray-400">
                  Try another status or search.
                </p>

              </div>

            </div>
          ) : (
            <>

              <div className="hidden overflow-x-auto lg:block">

                <table className="w-full min-w-[1100px]">

                  <thead>

                    <tr className="bg-gray-50 text-left">

                      <TableHead>
                        Hotel
                      </TableHead>

                      <TableHead>
                        Location
                      </TableHead>

                      <TableHead>
                        Rooms
                      </TableHead>

                      <TableHead>
                        Status
                      </TableHead>

                      <TableHead>
                        Submitted
                      </TableHead>

                      <TableHead>
                        Actions
                      </TableHead>

                    </tr>

                  </thead>

                  <tbody>

                    {filteredHotels.map(
                      (hotel) => (
                        <HotelRow
                          key={hotel.id}
                          hotel={hotel}
                          loading={
                            actionLoading ===
                            hotel.id
                          }
                          onView={() =>
                            openHotelDetails(
                              hotel
                            )
                          }
                          onEdit={() =>
                            openEditHotel(
                              hotel
                            )
                          }
                          onNotify={() =>
                            openNotification(
                              hotel
                            )
                          }
                          onStatus={
                            updateHotelStatus
                          }
                        />
                      )
                    )}

                  </tbody>

                </table>

              </div>

              <div className="divide-y divide-gray-100 lg:hidden">

                {filteredHotels.map(
                  (hotel) => (
                    <HotelMobileCard
                      key={hotel.id}
                      hotel={hotel}
                      loading={
                        actionLoading ===
                        hotel.id
                      }
                      onView={() =>
                        openHotelDetails(
                          hotel
                        )
                      }
                      onEdit={() =>
                        openEditHotel(
                          hotel
                        )
                      }
                      onNotify={() =>
                        openNotification(
                          hotel
                        )
                      }
                      onStatus={
                        updateHotelStatus
                      }
                    />
                  )
                )}

              </div>

            </>
          )}

        </section>

      </div>

      {selectedHotel && (
        <HotelDetailModal
          hotel={selectedHotel}
          loading={
            actionLoading ===
            selectedHotel.id
          }
          bookingStats={bookingStats}
          bookingStatsLoading={bookingStatsLoading}
          bookingStatsError={bookingStatsError}
          onClose={closeHotelDetails}
          onEdit={() =>
            openEditHotel(
              selectedHotel
            )
          }
          onNotify={() =>
            openNotification(
              selectedHotel
            )
          }
          onVerify={() =>
            toggleHotelVerification(
              selectedHotel
            )
          }
          onStatus={
            updateHotelStatus
          }
        />
      )}

      {editingHotel && (
        <EditHotelModal
          form={editForm}
          saving={savingEdit}
          onChange={
            handleEditChange
          }
          onClose={() =>
            setEditingHotel(null)
          }
          onSubmit={
            saveHotelEdit
          }
        />
      )}

      {notifyingHotel && (
        <NotificationModal
          hotel={notifyingHotel}
          form={notificationForm}
          sending={sendingNotification}
          onChange={
            handleNotificationChange
          }
          onClose={
            closeNotification
          }
          onSubmit={
            sendHotelNotification
          }
        />
      )}

    </DashboardLayout>
  );
}

function HotelRow({
  hotel,
  loading,
  onView,
  onEdit,
  onNotify,
  onStatus,
}) {
  return (
    <tr className="border-t border-gray-100 hover:bg-gray-50/60">

      <td className="px-6 py-5">

        <p className="font-black text-gray-900">
          {hotel.hotel_name ||
            "Unnamed Hotel"}
        </p>

        <p className="mt-1 text-xs font-semibold text-gray-400">
          {hotel.business_name ||
            "No owner name"}
        </p>

      </td>

      <td className="px-6 py-5">

        <div className="flex items-center gap-2 text-sm font-bold text-gray-600">

          <MapPin size={15} />

          {hotel.city ||
            "Not provided"}

        </div>

      </td>

      <td className="px-6 py-5 text-sm font-black text-gray-700">
        {hotel.number_of_rooms || 0}
      </td>

      <td className="px-6 py-5">
        <StatusBadge
          status={hotel.status}
        />
      </td>

      <td className="px-6 py-5 text-sm font-semibold text-gray-500">
        {formatDate(
          hotel.submitted_at ||
            hotel.created_at
        )}
      </td>

      <td className="px-6 py-5">

        <div className="flex flex-wrap items-center gap-2">

          <IconButton
            icon={Eye}
            onClick={onView}
            title="View"
          />

          <IconButton
            icon={Pencil}
            onClick={onEdit}
            title="Edit"
          />

          <IconButton
            icon={Bell}
            onClick={onNotify}
            title="Send Notification"
          />

          <QuickActions
            hotel={hotel}
            loading={loading}
            onStatus={onStatus}
          />

        </div>

      </td>

    </tr>
  );
}

function HotelMobileCard({
  hotel,
  loading,
  onView,
  onEdit,
  onNotify,
  onStatus,
}) {
  return (
    <article className="p-5">

      <div className="flex items-start justify-between gap-4">

        <div>

          <h3 className="font-black text-gray-900">
            {hotel.hotel_name}
          </h3>

          <p className="mt-1 text-xs font-semibold text-gray-400">
            {hotel.business_name}
          </p>

        </div>

        <StatusBadge
          status={hotel.status}
        />

      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">

        <Detail
          label="City"
          value={hotel.city}
        />

        <Detail
          label="Rooms"
          value={hotel.number_of_rooms}
        />

      </div>

      <div className="mt-5 flex flex-wrap gap-2">

        <button
          type="button"
          onClick={onView}
          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-extrabold text-gray-600"
        >
          View
        </button>

        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-extrabold text-gray-600"
        >
          Edit
        </button>

        <button
          type="button"
          onClick={onNotify}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-extrabold text-gray-600"
        >
          <Bell size={14} />
          Notify
        </button>

        <QuickActions
          hotel={hotel}
          loading={loading}
          onStatus={onStatus}
        />

      </div>

    </article>
  );
}

function QuickActions({
  hotel,
  loading,
  onStatus,
}) {
  if (loading) {
    return (
      <Loader2
        size={18}
        className="animate-spin"
        style={{
          color:
            "var(--primary)",
        }}
      />
    );
  }

  if (
    hotel.status === "pending"
  ) {
    return (
      <>
        <ActionButton
          label="Approve"
          type="success"
          onClick={() =>
            onStatus(
              hotel,
              "approved"
            )
          }
        />

        <ActionButton
          label="Need Info"
          type="warning"
          onClick={() =>
            onStatus(
              hotel,
              "additional_info_required"
            )
          }
        />

        <ActionButton
          label="Reject"
          type="danger"
          onClick={() =>
            onStatus(
              hotel,
              "rejected"
            )
          }
        />
      </>
    );
  }

  if (
    hotel.status ===
    "additional_info_required"
  ) {
    return (
      <>
        <ActionButton
          label="Approve"
          type="success"
          onClick={() =>
            onStatus(
              hotel,
              "approved"
            )
          }
        />

        <ActionButton
          label="Reject"
          type="danger"
          onClick={() =>
            onStatus(
              hotel,
              "rejected"
            )
          }
        />
      </>
    );
  }

  if (
    hotel.status === "approved"
  ) {
    return (
      <ActionButton
        label="Activate"
        type="success"
        onClick={() =>
          onStatus(
            hotel,
            "active"
          )
        }
      />
    );
  }

  if (
    hotel.status === "active"
  ) {
    return (
      <ActionButton
        label="Suspend"
        type="warning"
        onClick={() =>
          onStatus(
            hotel,
            "suspended"
          )
        }
      />
    );
  }

  if (
    hotel.status === "suspended"
  ) {
    return (
      <button
        type="button"
        onClick={() =>
          onStatus(
            hotel,
            "active"
          )
        }
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-700 hover:bg-emerald-100"
      >
        <RotateCcw size={14} />

        Reactivate
      </button>
    );
  }

  if (
    hotel.status === "rejected"
  ) {
    return (
      <span className="rounded-lg bg-red-50 px-3 py-2 text-xs font-extrabold text-red-600">
        Rejected
      </span>
    );
  }

  return null;
}

function HotelDetailModal({
  hotel,
  loading,
  bookingStats,
  bookingStatsLoading,
  bookingStatsError,
  onClose,
  onEdit,
  onNotify,
  onVerify,
  onStatus,
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">

      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[30px] bg-white shadow-2xl">

        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-gray-100 bg-white p-6">

          <div>

            <p
              className="text-xs font-black uppercase tracking-wider"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Hotel Application
            </p>

            <h2 className="mt-2 text-2xl font-black text-gray-900">
              {hotel.hotel_name}
            </h2>

            <div className="mt-3">
              <StatusBadge
                status={hotel.status}
              />
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600"
          >
            <X size={18} />
          </button>

        </div>

        {hotel.cover_image_url && (
          <div className="px-6 pt-6">

            <img
              src={
                hotel.cover_image_url
              }
              alt={
                hotel.hotel_name
              }
              className="h-56 w-full rounded-2xl object-cover"
            />

          </div>
        )}

        <div className="grid gap-5 p-6 sm:grid-cols-2">

          <Detail
            label="Business / Owner"
            value={
              hotel.business_name
            }
          />

          <Detail
            label="Category"
            value={
              hotel.category
            }
          />

          <Detail
            label="Email"
            value={hotel.email}
          />

          <Detail
            label="Phone"
            value={hotel.phone}
          />

          <Detail
            label="City"
            value={hotel.city}
          />

          <Detail
            label="Country"
            value={hotel.country}
          />

          <Detail
            label="Number of Rooms"
            value={
              hotel.number_of_rooms
            }
          />

          <Detail
            label="Verified"
            value={
              hotel.is_verified
                ? "Yes"
                : "No"
            }
          />

          <div className="sm:col-span-2">

            <Detail
              label="Address"
              value={
                hotel.hotel_address
              }
            />

          </div>

          <div className="sm:col-span-2">

            <Detail
              label="Description"
              value={
                hotel.description
              }
            />

          </div>

          {hotel.google_maps_url && (
            <div className="sm:col-span-2">

              <a
                href={
                  hotel.google_maps_url
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-black"
                style={{
                  color:
                    "var(--primary)",
                }}
              >
                <MapPin size={16} />

                Open Google Maps
              </a>

            </div>
          )}

          <div className="sm:col-span-2 rounded-2xl border border-gray-100 bg-gray-50 p-5">

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Booking Statistics
                </p>

                <p className="mt-1 text-sm font-semibold text-gray-500">
                  Live booking totals for this hotel
                </p>
              </div>

              {bookingStatsLoading && (
                <Loader2
                  size={19}
                  className="animate-spin"
                  style={{
                    color:
                      "var(--primary)",
                  }}
                />
              )}
            </div>

            {bookingStatsError ? (
              <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">
                {bookingStatsError}
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <BookingStat
                  label="Total Bookings"
                  value={bookingStats.total}
                />

                <BookingStat
                  label="Pending"
                  value={bookingStats.pending}
                />

                <BookingStat
                  label="Confirmed"
                  value={bookingStats.confirmed}
                />

                <BookingStat
                  label="Completed"
                  value={bookingStats.checkedOut}
                />

                <BookingStat
                  label="Cancelled"
                  value={bookingStats.cancelled}
                />

                <BookingStat
                  label="Guests"
                  value={bookingStats.guests}
                />

                <BookingStat
                  label="Cleaning Eligible"
                  value={
                    bookingStats.cleaningEligible
                  }
                />

                <div className="rounded-xl bg-white p-4">
                  <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">
                    Paid Revenue
                  </p>

                  <p className="mt-2 text-lg font-black text-gray-900">
                    {formatCurrency(
                      bookingStats.paidRevenue
                    )}
                  </p>
                </div>
              </div>
            )}

          </div>

          {hotel.rejection_reason && (
            <div className="sm:col-span-2 rounded-2xl bg-red-50 p-4">

              <p className="text-xs font-black uppercase text-red-500">
                Rejection Reason
              </p>

              <p className="mt-2 text-sm font-semibold text-red-700">
                {
                  hotel.rejection_reason
                }
              </p>

            </div>
          )}

          {hotel.requested_changes && (
            <div className="sm:col-span-2 rounded-2xl bg-amber-50 p-4">

              <div className="flex items-center gap-2 text-amber-700">

                <Info size={16} />

                <p className="text-xs font-black uppercase">
                  Additional Information Required
                </p>

              </div>

              <p className="mt-2 text-sm font-semibold text-amber-800">
                {
                  hotel.requested_changes
                }
              </p>

            </div>
          )}

        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 p-6">

          <button
            type="button"
            onClick={onVerify}
            disabled={loading}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold ${
              hotel.is_verified
                ? "border border-amber-200 bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            <CheckCircle2 size={16} />

            {hotel.is_verified
              ? "Remove Verification"
              : "Verify Hotel"}
          </button>

          <button
            type="button"
            onClick={onNotify}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700"
          >
            <Bell size={16} />

            Send Notification
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700"
          >
            <Pencil size={16} />

            Edit Hotel
          </button>

          <QuickActions
            hotel={hotel}
            loading={loading}
            onStatus={onStatus}
          />

        </div>

      </div>

    </div>
  );
}

function NotificationModal({
  hotel,
  form,
  sending,
  onChange,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4">

      <div className="w-full max-w-xl rounded-[30px] bg-white shadow-2xl">

        <div className="flex items-start justify-between border-b border-gray-100 p-6">

          <div>

            <p
              className="text-xs font-black uppercase tracking-wider"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Owner Communication
            </p>

            <h2 className="mt-1 text-2xl font-black text-gray-900">
              Send Notification
            </h2>

            <p className="mt-2 text-sm font-semibold text-gray-400">
              {hotel.hotel_name}
            </p>

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600 disabled:opacity-50"
          >
            <X size={18} />
          </button>

        </div>

        <form
          onSubmit={onSubmit}
          className="p-6"
        >

          <div className="rounded-2xl bg-gray-50 p-4">
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  color:
                    "var(--primary)",
                  backgroundColor:
                    "var(--primary-soft)",
                }}
              >
                <Bell size={18} />
              </div>

              <div>
                <p className="text-sm font-black text-gray-800">
                  In-app notification + email
                </p>

                <p className="mt-1 text-xs font-semibold leading-5 text-gray-500">
                  The hotel owner will receive this message inside StaySaudi. The email function will also be called.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <Field label="Title">
              <input
                name="title"
                value={form.title}
                onChange={onChange}
                maxLength={120}
                placeholder="Example: Important hotel update"
                className="form-input"
              />
            </Field>
          </div>

          <div className="mt-5">
            <Field label="Message">
              <textarea
                name="message"
                value={form.message}
                onChange={onChange}
                rows={6}
                maxLength={1500}
                placeholder="Write the message for the hotel owner..."
                className="form-input resize-none"
              />
            </Field>
          </div>

          <div className="mt-7 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-extrabold text-gray-600 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={sending}
              className="primary-btn min-w-[170px] justify-center disabled:opacity-60"
            >
              {sending ? (
                <>
                  <Loader2
                    size={17}
                    className="mr-2 animate-spin"
                  />
                  Sending...
                </>
              ) : (
                <>
                  <Bell
                    size={16}
                    className="mr-2"
                  />
                  Send Notification
                </>
              )}
            </button>
          </div>

        </form>

      </div>

    </div>
  );
}

function EditHotelModal({
  form,
  saving,
  onChange,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">

      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[30px] bg-white shadow-2xl">

        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white p-6">

          <div>

            <p
              className="text-xs font-black uppercase tracking-wider"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Administrator
            </p>

            <h2 className="mt-1 text-2xl font-black">
              Edit Hotel
            </h2>

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600"
          >
            <X size={18} />
          </button>

        </div>

        <form
          onSubmit={onSubmit}
          className="p-6"
        >

          <div className="grid gap-5 sm:grid-cols-2">

            <Field label="Hotel Name">

              <input
                name="hotel_name"
                value={
                  form.hotel_name
                }
                onChange={onChange}
                className="form-input"
              />

            </Field>

            <Field label="Business / Owner Name">

              <input
                name="business_name"
                value={
                  form.business_name
                }
                onChange={onChange}
                className="form-input"
              />

            </Field>

            <Field label="Email">

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={onChange}
                className="form-input"
              />

            </Field>

            <Field label="Phone">

              <input
                name="phone"
                value={form.phone}
                onChange={onChange}
                className="form-input"
              />

            </Field>

            <Field label="City">

              <input
                name="city"
                value={form.city}
                onChange={onChange}
                className="form-input"
              />

            </Field>

            <Field label="Country">

              <input
                name="country"
                value={form.country}
                onChange={onChange}
                className="form-input"
              />

            </Field>

            <Field label="Number of Rooms">

              <input
                type="number"
                min="1"
                name="number_of_rooms"
                value={
                  form.number_of_rooms
                }
                onChange={onChange}
                className="form-input"
              />

            </Field>

            <Field label="Category">

              <select
                name="category"
                value={
                  form.category
                }
                onChange={onChange}
                className="form-input"
              >
                <option value="">
                  Select Category
                </option>

                <option value="1 Star">
                  1 Star
                </option>

                <option value="2 Star">
                  2 Star
                </option>

                <option value="3 Star">
                  3 Star
                </option>

                <option value="4 Star">
                  4 Star
                </option>

                <option value="5 Star">
                  5 Star
                </option>

                <option value="Boutique">
                  Boutique
                </option>

                <option value="Guest House">
                  Guest House
                </option>

                <option value="Apartment">
                  Apartment
                </option>
              </select>

            </Field>

            <div className="sm:col-span-2">

              <Field label="Hotel Address">

                <input
                  name="hotel_address"
                  value={
                    form.hotel_address
                  }
                  onChange={onChange}
                  className="form-input"
                />

              </Field>

            </div>

            <div className="sm:col-span-2">

              <Field label="Google Maps URL">

                <input
                  name="google_maps_url"
                  value={
                    form.google_maps_url
                  }
                  onChange={onChange}
                  className="form-input"
                />

              </Field>

            </div>

            <div className="sm:col-span-2">

              <Field label="Hotel Description">

                <textarea
                  rows={5}
                  name="description"
                  value={
                    form.description
                  }
                  onChange={onChange}
                  className="form-input resize-none"
                />

              </Field>

            </div>

          </div>

          <div className="mt-7 flex justify-end gap-3">

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-extrabold text-gray-600"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="primary-btn min-w-[150px] justify-center"
            >
              {saving ? (
                <>
                  <Loader2
                    size={17}
                    className="mr-2 animate-spin"
                  />

                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}

function ActionButton({
  label,
  type,
  onClick,
}) {
  const classes = {
    success:
      "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",

    warning:
      "bg-amber-50 text-amber-700 hover:bg-amber-100",

    danger:
      "bg-red-50 text-red-700 hover:bg-red-100",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-2 text-xs font-extrabold ${
        classes[type] ||
        "bg-gray-100 text-gray-600"
      }`}
    >
      {label}
    </button>
  );
}

function IconButton({
  icon: Icon,
  onClick,
  title,
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
    >
      <Icon size={16} />
    </button>
  );
}

function Field({
  label,
  children,
}) {
  return (
    <label className="block">

      <span className="mb-2 block text-sm font-extrabold text-gray-700">
        {label}
      </span>

      {children}

    </label>
  );
}

function Detail({
  label,
  value,
}) {
  return (
    <div>

      <p className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-bold leading-6 text-gray-700">
        {value || "Not provided"}
      </p>

    </div>
  );
}

function BookingStat({
  label,
  value,
}) {
  return (
    <div className="rounded-xl bg-white p-4">
      <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-xl font-black text-gray-900">
        {value}
      </p>
    </div>
  );
}


function StatCard({
  title,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm">

      <div
        className="flex h-11 w-11 items-center justify-center rounded-xl"
        style={{
          color:
            "var(--primary)",

          backgroundColor:
            "var(--primary-soft)",
        }}
      >
        <Icon size={21} />
      </div>

      <p className="mt-4 text-xs font-black uppercase tracking-wider text-gray-400">
        {title}
      </p>

      <p className="mt-1 text-3xl font-black text-gray-900">
        {value}
      </p>

    </div>
  );
}

function TableHead({
  children,
}) {
  return (
    <th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-gray-400">
      {children}
    </th>
  );
}

function StatusBadge({
  status,
}) {
  const classes = {
    draft:
      "bg-gray-100 text-gray-600",

    pending:
      "bg-amber-50 text-amber-700",

    additional_info_required:
      "bg-orange-50 text-orange-700",

    approved:
      "bg-blue-50 text-blue-700",

    active:
      "bg-emerald-50 text-emerald-700",

    rejected:
      "bg-red-50 text-red-700",

    suspended:
      "bg-gray-200 text-gray-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-extrabold ${
        classes[status] ||
        classes.draft
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function formatStatus(
  status
) {
  if (!status) {
    return "Unknown";
  }

  return status
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (letter) =>
        letter.toUpperCase()
    );
}

function formatCurrency(value) {
  return new Intl.NumberFormat(
    "en-SA",
    {
      style: "currency",
      currency: "SAR",
      maximumFractionDigits: 2,
    }
  ).format(
    Number(value || 0)
  );
}


function formatDate(
  value
) {
  if (!value) {
    return "N/A";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "N/A";
  }

  return new Intl.DateTimeFormat(
    "en-SA",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  ).format(date);
}
