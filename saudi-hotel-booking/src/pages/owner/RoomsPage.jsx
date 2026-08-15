import {
  BedDouble,
  Building2,
  CircleDollarSign,
  Images,
  Loader2,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import RoomPhotosModal from "../../components/rooms/RoomPhotosModal";
import useAuth from "../../hooks/useAuth";
import {
  isSupabaseConfigured,
  supabase,
} from "../../lib/supabase";


const EMPTY_FORM = {
  roomName: "",
  roomType: "Standard Room",
  description: "",
  pricePerNight: "",
  totalRooms: "1",
  availableRooms: "1",
  maxGuests: "2",
  bedType: "King Bed",
  roomSize: "",
  amenities: "",
  imageUrl: "",
  isActive: true,
};

function canManageApprovedHotel(
  hotel
) {
  return Boolean(
    hotel &&
      [
        "approved",
        "active",
      ].includes(
        hotel.status
      )
  );
}


async function getHotel(
  userId,
  hotelId
) {
  if (
    !isSupabaseConfigured ||
    !supabase
  ) {
    return {
      data: null,
      error: new Error(
        "Supabase is not connected."
      ),
    };
  }


  if (hotelId) {
    const {
      data,
      error,
    } = await supabase
      .from("hotels")
      .select(
        `
          id,
          owner_id,
          hotel_name,
          city,
          country,
          status,
          number_of_rooms
        `
      )
      .eq("id", hotelId)
      .maybeSingle();


    if (error) {
      return {
        data: null,
        error,
      };
    }


    if (data) {
      return {
        data,
        error: null,
      };
    }
  }


  const {
    data,
    error,
  } = await supabase
    .from("hotels")
    .select(
      `
        id,
        owner_id,
        hotel_name,
        city,
        country,
        status,
        number_of_rooms
      `
    )
    .eq("owner_id", userId)
    .order("created_at", {
      ascending: false,
    })
    .limit(1)
    .maybeSingle();


  return {
    data,
    error,
  };
}


async function getRooms(
  hotelId
) {
  if (!supabase || !hotelId) {
    return {
      data: [],
      error: null,
    };
  }


  return await supabase
    .from("rooms")
    .select(
      `
        id,
        hotel_id,
        room_name,
        room_type,
        description,
        price_per_night,
        total_rooms,
        available_rooms,
        max_guests,
        bed_type,
        room_size_sqm,
        amenities,
        image_url,
        is_active,
        created_at,
        updated_at
      `
    )
    .eq("hotel_id", hotelId)
    .order("created_at", {
      ascending: false,
    });
}


async function loadPageData(
  userId,
  profileHotelId
) {
  const {
    data: hotel,
    error: hotelError,
  } = await getHotel(
    userId,
    profileHotelId
  );


  if (hotelError) {
    return {
      hotel: null,
      rooms: [],
      error: hotelError,
    };
  }


  if (!hotel) {
    return {
      hotel: null,
      rooms: [],
      error: new Error(
        "No hotel is linked with this account."
      ),
    };
  }


  const {
    data: rooms,
    error: roomsError,
  } = await getRooms(
    hotel.id
  );


  return {
    hotel,
    rooms: rooms || [],
    error: roomsError,
  };
}


export default function RoomsPage() {
  const {
    user,
    profile,
  } = useAuth();


  const [hotel, setHotel] =
    useState(null);

  const [rooms, setRooms] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    actionLoading,
    setActionLoading,
  ] = useState(null);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [
    showModal,
    setShowModal,
  ] = useState(false);

  const [
    editingRoom,
    setEditingRoom,
  ] = useState(null);

  const [
    photoRoom,
    setPhotoRoom,
  ] = useState(null);

  const [form, setForm] =
    useState(EMPTY_FORM);


  useEffect(() => {
    let cancelled = false;


    async function initialLoad() {
      const result =
        await loadPageData(
          user?.id,
          profile?.hotel_id
        );


      if (cancelled) {
        return;
      }


      if (result.error) {
        console.error(
          "Rooms page load error:",
          result.error
        );

        setHotel(
          result.hotel
        );

        setRooms(
          result.rooms || []
        );

        setError(
          result.error.message ||
            "Unable to load rooms."
        );

        setLoading(false);

        return;
      }


      setHotel(result.hotel);

      setRooms(
        result.rooms || []
      );

      setError("");

      setLoading(false);
    }


    void initialLoad();


    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    profile?.hotel_id,
  ]);


  const filteredRooms =
    useMemo(() => {
      const query =
        search
          .trim()
          .toLowerCase();


      if (!query) {
        return rooms;
      }


      return rooms.filter(
        (room) =>
          room.room_name
            ?.toLowerCase()
            .includes(query) ||
          room.room_type
            ?.toLowerCase()
            .includes(query) ||
          room.bed_type
            ?.toLowerCase()
            .includes(query)
      );
    }, [
      rooms,
      search,
    ]);


  const stats =
    useMemo(() => {
      const totalInventory =
        rooms.reduce(
          (total, room) =>
            total +
            Number(
              room.total_rooms ||
                0
            ),
          0
        );


      const availableInventory =
        rooms.reduce(
          (total, room) =>
            total +
            Number(
              room.available_rooms ||
                0
            ),
          0
        );


      const activeRooms =
        rooms.filter(
          (room) =>
            room.is_active
        ).length;


      const totalPrice =
        rooms.reduce(
          (total, room) =>
            total +
            Number(
              room.price_per_night ||
                0
            ),
          0
        );


      const averagePrice =
        rooms.length
          ? totalPrice /
            rooms.length
          : 0;


      return {
        roomTypes:
          rooms.length,

        totalInventory,

        availableInventory,

        activeRooms,

        averagePrice,
      };
    }, [rooms]);


  async function refreshRooms() {
    if (!user?.id) {
      return;
    }


    setRefreshing(true);
    setError("");
    setMessage("");


    const result =
      await loadPageData(
        user.id,
        profile?.hotel_id
      );


    if (result.error) {
      setError(
        result.error.message ||
          "Unable to refresh rooms."
      );
    } else {
      setHotel(
        result.hotel
      );

      setRooms(
        result.rooms || []
      );
    }


    setRefreshing(false);
  }


  function handleChange(
    event
  ) {
    const {
      name,
      value,
      type,
      checked,
    } = event.target;


    setForm((current) => ({
      ...current,

      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));


    setError("");
  }


  function openAddModal() {
    setEditingRoom(null);

    setForm({
      ...EMPTY_FORM,
    });

    setError("");
    setMessage("");

    setShowModal(true);
  }


  function openEditModal(
    room
  ) {
    setEditingRoom(room);

    setForm({
      roomName:
        room.room_name || "",

      roomType:
        room.room_type ||
        "Standard Room",

      description:
        room.description || "",

      pricePerNight:
        String(
          room.price_per_night ??
            ""
        ),

      totalRooms:
        String(
          room.total_rooms ?? 1
        ),

      availableRooms:
        String(
          room.available_rooms ??
            1
        ),

      maxGuests:
        String(
          room.max_guests ?? 2
        ),

      bedType:
        room.bed_type ||
        "King Bed",

      roomSize:
        room.room_size_sqm
          ? String(
              room.room_size_sqm
            )
          : "",

      amenities:
        Array.isArray(
          room.amenities
        )
          ? room.amenities.join(
              ", "
            )
          : "",

      imageUrl:
        room.image_url || "",

      isActive:
        Boolean(
          room.is_active
        ),
    });


    setError("");
    setMessage("");

    setShowModal(true);
  }


  function closeModal() {
    if (saving) {
      return;
    }


    setShowModal(false);

    setEditingRoom(null);

    setForm({
      ...EMPTY_FORM,
    });
  }


  function validateForm() {
    if (!hotel?.id) {
      setError(
        "Hotel could not be found."
      );

      return false;
    }


    if (
      !form.roomName.trim()
    ) {
      setError(
        "Room name is required."
      );

      return false;
    }


    if (
      !form.roomType.trim()
    ) {
      setError(
        "Room type is required."
      );

      return false;
    }


    const price =
      Number(
        form.pricePerNight
      );


    if (
      Number.isNaN(price) ||
      price < 0
    ) {
      setError(
        "Enter a valid price per night."
      );

      return false;
    }


    const total =
      Number(
        form.totalRooms
      );


    const available =
      Number(
        form.availableRooms
      );


    const guests =
      Number(
        form.maxGuests
      );


    if (
      !Number.isInteger(
        total
      ) ||
      total < 1
    ) {
      setError(
        "Total rooms must be at least 1."
      );

      return false;
    }


    if (
      !Number.isInteger(
        available
      ) ||
      available < 0
    ) {
      setError(
        "Available rooms cannot be negative."
      );

      return false;
    }


    if (
      available > total
    ) {
      setError(
        "Available rooms cannot be greater than total rooms."
      );

      return false;
    }


    if (
      !Number.isInteger(
        guests
      ) ||
      guests < 1
    ) {
      setError(
        "Maximum guests must be at least 1."
      );

      return false;
    }


    return true;
  }


  async function saveRoom(
    event
  ) {
    event.preventDefault();


    if (
      !validateForm()
    ) {
      return;
    }


    if (
      !supabase ||
      !hotel?.id
    ) {
      setError(
        "Supabase or hotel is unavailable."
      );

      return;
    }


    setSaving(true);
    setError("");
    setMessage("");


    const amenities =
      form.amenities
        .split(",")
        .map(
          (item) =>
            item.trim()
        )
        .filter(Boolean);


    const payload = {
      hotel_id:
        hotel.id,

      room_name:
        form.roomName.trim(),

      room_type:
        form.roomType.trim(),

      description:
        form.description.trim() ||
        null,

      price_per_night:
        Number(
          form.pricePerNight
        ),

      total_rooms:
        Number(
          form.totalRooms
        ),

      available_rooms:
        Number(
          form.availableRooms
        ),

      max_guests:
        Number(
          form.maxGuests
        ),

      bed_type:
        form.bedType.trim() ||
        null,

      room_size_sqm:
        form.roomSize
          ? Number(
              form.roomSize
            )
          : null,

      amenities,

      image_url:
        form.imageUrl.trim() ||
        null,

      is_active:
        form.isActive,
    };


    let result;


    if (editingRoom) {
      result =
        await supabase
          .from("rooms")
          .update(payload)
          .eq(
            "id",
            editingRoom.id
          )
          .eq(
            "hotel_id",
            hotel.id
          )
          .select()
          .single();
    } else {
      result =
        await supabase
          .from("rooms")
          .insert(payload)
          .select()
          .single();
    }


    if (result.error) {
      console.error(
        "Save room error:",
        result.error
      );

      setError(
        result.error.message ||
          "Unable to save room."
      );

      setSaving(false);

      return;
    }


    if (editingRoom) {
      setRooms(
        (current) =>
          current.map(
            (room) =>
              room.id ===
              result.data.id
                ? result.data
                : room
          )
      );


      setMessage(
        `${result.data.room_name} updated successfully.`
      );
    } else {
      setRooms(
        (current) => [
          result.data,
          ...current,
        ]
      );


      setMessage(
        `${result.data.room_name} added successfully.`
      );
    }


    setSaving(false);

    setShowModal(false);

    setEditingRoom(null);

    setForm({
      ...EMPTY_FORM,
    });
  }


  async function toggleRoom(
    room
  ) {
    if (!supabase) {
      return;
    }


    setActionLoading(
      room.id
    );

    setError("");
    setMessage("");


    const nextStatus =
      !room.is_active;


    const {
      data,
      error: updateError,
    } = await supabase
      .from("rooms")
      .update({
        is_active:
          nextStatus,
      })
      .eq("id", room.id)
      .select()
      .single();


    if (updateError) {
      console.error(
        "Toggle room error:",
        updateError
      );

      setError(
        updateError.message ||
          "Unable to change room status."
      );
    } else {
      setRooms(
        (current) =>
          current.map(
            (item) =>
              item.id === data.id
                ? data
                : item
          )
      );


      setMessage(
        `${data.room_name} ${
          nextStatus
            ? "activated"
            : "deactivated"
        }.`
      );
    }


    setActionLoading(null);
  }


  async function deleteRoom(
    room
  ) {
    if (!supabase) {
      return;
    }


    const confirmed =
      window.confirm(
        `Delete "${room.room_name}"?`
      );


    if (!confirmed) {
      return;
    }


    setActionLoading(
      room.id
    );

    setError("");
    setMessage("");


    const {
      error: deleteError,
    } = await supabase
      .from("rooms")
      .delete()
      .eq("id", room.id);


    if (deleteError) {
      console.error(
        "Delete room error:",
        deleteError
      );

      setError(
        deleteError.message ||
          "Unable to delete room."
      );
    } else {
      setRooms(
        (current) =>
          current.filter(
            (item) =>
              item.id !== room.id
          )
      );


      setMessage(
        `${room.room_name} deleted successfully.`
      );
    }


    setActionLoading(null);
  }


  if (loading) {
    return (
      <DashboardLayout type="owner">
        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="text-center">
            <Loader2
              size={38}
              className="mx-auto animate-spin"
              style={{
                color:
                  "var(--primary)",
              }}
            />

            <p className="mt-4 text-sm font-extrabold text-gray-400">
              Loading rooms...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }


  return (
    <DashboardLayout type="owner">
      <div className="pb-12">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p
              className="text-sm font-black uppercase tracking-[0.13em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Room Management
            </p>

            <h1 className="mt-2 text-3xl font-black text-gray-900">
              Rooms
            </h1>

            <p className="mt-2 text-sm font-medium text-gray-500">
              {hotel
                ? `Manage rooms for ${hotel.hotel_name}.`
                : "Manage your hotel rooms."}
            </p>
          </div>


          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={
                refreshRooms
              }
              disabled={
                refreshing
              }
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>


            <button
              type="button"
              onClick={
                openAddModal
              }
              disabled={
                !canManageApprovedHotel(
                  hotel
                )
              }
              className="primary-btn disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus
                size={18}
                className="mr-2"
              />

              Add Room
            </button>
          </div>
        </div>


        {hotel &&
          !canManageApprovedHotel(
            hotel
          ) && (
            <div className="mt-6 rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm font-bold text-amber-700">
              Hotel must be approved
              before rooms can be
              added.
            </div>
          )}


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


        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Room Types"
            value={
              stats.roomTypes
            }
            text="Configured room types"
            icon={BedDouble}
          />

          <StatCard
            title="Total Inventory"
            value={
              stats.totalInventory
            }
            text="Total physical rooms"
            icon={Building2}
          />

          <StatCard
            title="Available"
            value={
              stats.availableInventory
            }
            text="Currently available"
            icon={Users}
          />

          <StatCard
            title="Average Price"
            value={`SAR ${formatMoney(
              stats.averagePrice
            )}`}
            text="Average nightly rate"
            icon={
              CircleDollarSign
            }
          />
        </div>


        <section className="mt-7 overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-black text-gray-900">
                Hotel Rooms
              </h2>

              <p className="mt-1 text-sm font-medium text-gray-400">
                {rooms.length} room
                type
                {rooms.length === 1
                  ? ""
                  : "s"}{" "}
                configured
              </p>
            </div>


            <div className="relative w-full sm:w-72">
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target
                      .value
                  )
                }
                placeholder="Search rooms..."
                className="form-input pl-11"
              />
            </div>
          </div>


          {filteredRooms.length ===
          0 ? (
            <div className="flex min-h-[350px] items-center justify-center p-8">
              <div className="max-w-md text-center">
                <div
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
                  style={{
                    color:
                      "var(--primary)",
                    backgroundColor:
                      "var(--primary-soft)",
                  }}
                >
                  <BedDouble
                    size={29}
                  />
                </div>

                <h3 className="mt-5 text-lg font-black text-gray-800">
                  {rooms.length === 0
                    ? "No rooms added yet"
                    : "No rooms found"}
                </h3>

                <p className="mt-2 text-sm font-medium leading-6 text-gray-400">
                  {rooms.length === 0
                    ? "Add your first room type to start building your hotel inventory."
                    : "Try another search term."}
                </p>

                {rooms.length ===
                  0 &&
                  canManageApprovedHotel(
                    hotel
                  ) && (
                    <button
                      type="button"
                      onClick={
                        openAddModal
                      }
                      className="primary-btn mt-6"
                    >
                      <Plus
                        size={18}
                        className="mr-2"
                      />

                      Add First Room
                    </button>
                  )}
              </div>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1000px]">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <TableHead>
                        Room
                      </TableHead>

                      <TableHead>
                        Price
                      </TableHead>

                      <TableHead>
                        Inventory
                      </TableHead>

                      <TableHead>
                        Guests
                      </TableHead>

                      <TableHead>
                        Status
                      </TableHead>

                      <TableHead>
                        Actions
                      </TableHead>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredRooms.map(
                      (room) => (
                        <RoomRow
                          key={
                            room.id
                          }
                          room={
                            room
                          }
                          onPhotos={() =>
                            setPhotoRoom(
                              room
                            )
                          }
                          loading={
                            actionLoading ===
                            room.id
                          }
                          onEdit={() =>
                            openEditModal(
                              room
                            )
                          }
                          onToggle={() =>
                            toggleRoom(
                              room
                            )
                          }
                          onDelete={() =>
                            deleteRoom(
                              room
                            )
                          }
                        />
                      )
                    )}
                  </tbody>
                </table>
              </div>


              <div className="divide-y divide-gray-100 lg:hidden">
                {filteredRooms.map(
                  (room) => (
                    <RoomMobileCard
                      key={room.id}
                      room={room}
                      onPhotos={() =>
                        setPhotoRoom(
                          room
                        )
                      }
                      loading={
                        actionLoading ===
                        room.id
                      }
                      onEdit={() =>
                        openEditModal(
                          room
                        )
                      }
                      onToggle={() =>
                        toggleRoom(
                          room
                        )
                      }
                      onDelete={() =>
                        deleteRoom(
                          room
                        )
                      }
                    />
                  )
                )}
              </div>
            </>
          )}
        </section>
      </div>


      {showModal && (
        <RoomModal
          form={form}
          editingRoom={
            editingRoom
          }
          saving={saving}
          error={error}
          onChange={
            handleChange
          }
          onClose={
            closeModal
          }
          onSubmit={
            saveRoom
          }
        />
      )}

      {photoRoom && (
        <RoomPhotosModal
          room={photoRoom}
          hotelId={hotel?.id}
          onClose={() =>
            setPhotoRoom(null)
          }
        />
      )}
</DashboardLayout>
  );
}


function RoomModal({
  form,
  editingRoom,
  saving,
  error,
  onChange,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-gray-100 bg-white p-6">
          <div>
            <p
              className="text-xs font-black uppercase tracking-[0.13em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Room Management
            </p>

            <h2 className="mt-2 text-2xl font-black">
              {editingRoom
                ? "Edit Room"
                : "Add New Room"}
            </h2>
          </div>


          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600"
          >
            <X size={20} />
          </button>
        </div>


        <form
          onSubmit={onSubmit}
        >
          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <Field
              label="Room Name"
              required
            >
              <input
                className="form-input"
                name="roomName"
                value={
                  form.roomName
                }
                onChange={
                  onChange
                }
                placeholder="Deluxe King Room"
              />
            </Field>


            <Field
              label="Room Type"
              required
            >
              <select
                className="form-input"
                name="roomType"
                value={
                  form.roomType
                }
                onChange={
                  onChange
                }
              >
                <option value="Standard Room">
                  Standard Room
                </option>

                <option value="Deluxe Room">
                  Deluxe Room
                </option>

                <option value="Superior Room">
                  Superior Room
                </option>

                <option value="Family Room">
                  Family Room
                </option>

                <option value="Executive Room">
                  Executive Room
                </option>

                <option value="Junior Suite">
                  Junior Suite
                </option>

                <option value="Executive Suite">
                  Executive Suite
                </option>

                <option value="Royal Suite">
                  Royal Suite
                </option>
              </select>
            </Field>


            <Field
              label="Price Per Night (SAR)"
              required
            >
              <input
                type="number"
                min="0"
                step="0.01"
                className="form-input"
                name="pricePerNight"
                value={
                  form.pricePerNight
                }
                onChange={
                  onChange
                }
                placeholder="750"
              />
            </Field>


            <Field
              label="Bed Type"
            >
              <select
                className="form-input"
                name="bedType"
                value={
                  form.bedType
                }
                onChange={
                  onChange
                }
              >
                <option value="Single Bed">
                  Single Bed
                </option>

                <option value="Twin Beds">
                  Twin Beds
                </option>

                <option value="Double Bed">
                  Double Bed
                </option>

                <option value="Queen Bed">
                  Queen Bed
                </option>

                <option value="King Bed">
                  King Bed
                </option>

                <option value="2 King Beds">
                  2 King Beds
                </option>
              </select>
            </Field>


            <Field
              label="Total Rooms"
              required
            >
              <input
                type="number"
                min="1"
                className="form-input"
                name="totalRooms"
                value={
                  form.totalRooms
                }
                onChange={
                  onChange
                }
              />
            </Field>


            <Field
              label="Available Rooms"
              required
            >
              <input
                type="number"
                min="0"
                className="form-input"
                name="availableRooms"
                value={
                  form.availableRooms
                }
                onChange={
                  onChange
                }
              />
            </Field>


            <Field
              label="Maximum Guests"
              required
            >
              <input
                type="number"
                min="1"
                className="form-input"
                name="maxGuests"
                value={
                  form.maxGuests
                }
                onChange={
                  onChange
                }
              />
            </Field>


            <Field
              label="Room Size (m²)"
            >
              <input
                type="number"
                min="0"
                step="0.01"
                className="form-input"
                name="roomSize"
                value={
                  form.roomSize
                }
                onChange={
                  onChange
                }
                placeholder="45"
              />
            </Field>


            <div className="sm:col-span-2">
              <Field label="Amenities">
                <input
                  className="form-input"
                  name="amenities"
                  value={
                    form.amenities
                  }
                  onChange={
                    onChange
                  }
                  placeholder="Wi-Fi, Air Conditioning, TV, Mini Bar, City View"
                />

                <p className="mt-2 text-xs font-semibold text-gray-400">
                  Separate amenities
                  with commas.
                </p>
              </Field>
            </div>


            <div className="sm:col-span-2">
              <Field label="Image URL">
                <input
                  type="url"
                  className="form-input"
                  name="imageUrl"
                  value={
                    form.imageUrl
                  }
                  onChange={
                    onChange
                  }
                  placeholder="https://..."
                />
              </Field>
            </div>


            <div className="sm:col-span-2">
              <Field label="Description">
                <textarea
                  rows={5}
                  className="form-input resize-none"
                  name="description"
                  value={
                    form.description
                  }
                  onChange={
                    onChange
                  }
                  placeholder="Describe this room..."
                />
              </Field>
            </div>


            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 p-5">
                <div>
                  <p className="text-sm font-black text-gray-800">
                    Active Room
                  </p>

                  <p className="mt-1 text-xs font-semibold text-gray-400">
                    Active rooms can
                    later be shown to
                    customers.
                  </p>
                </div>

                <input
                  type="checkbox"
                  name="isActive"
                  checked={
                    form.isActive
                  }
                  onChange={
                    onChange
                  }
                  className="h-5 w-5"
                  style={{
                    accentColor:
                      "var(--primary)",
                  }}
                />
              </label>
            </div>


            {error && (
              <div className="sm:col-span-2 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
                {error}
              </div>
            )}
          </div>


          <div className="sticky bottom-0 flex justify-end gap-3 border-t border-gray-100 bg-gray-50 p-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-extrabold text-gray-700"
            >
              Cancel
            </button>


            <button
              type="submit"
              disabled={saving}
              className="primary-btn min-w-[150px] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2
                    size={17}
                    className="mr-2 animate-spin"
                  />

                  Saving...
                </>
              ) : editingRoom ? (
                "Save Changes"
              ) : (
                "Add Room"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


function RoomRow({
  room,
  loading,
  onPhotos,
  onEdit,
  onToggle,
  onDelete,
}) {
  return (
    <tr className="border-t border-gray-100 hover:bg-gray-50/60">
      <td className="px-6 py-5">
        <div className="flex items-center gap-4">
          <RoomImage
            room={room}
          />

          <div>
            <p className="font-black text-gray-900">
              {room.room_name}
            </p>

            <p className="mt-1 text-xs font-semibold text-gray-400">
              {room.room_type}
              {room.bed_type
                ? ` • ${room.bed_type}`
                : ""}
            </p>

            {room.room_size_sqm && (
              <p className="mt-1 text-xs font-semibold text-gray-400">
                {
                  room.room_size_sqm
                }{" "}
                m²
              </p>
            )}
          </div>
        </div>
      </td>


      <td className="px-6 py-5">
        <p className="font-black text-gray-800">
          SAR{" "}
          {formatMoney(
            room.price_per_night
          )}
        </p>

        <p className="mt-1 text-xs font-semibold text-gray-400">
          per night
        </p>
      </td>


      <td className="px-6 py-5">
        <p className="text-sm font-extrabold text-gray-700">
          {
            room.available_rooms
          }{" "}
          / {room.total_rooms}
        </p>

        <p className="mt-1 text-xs font-semibold text-gray-400">
          available
        </p>
      </td>


      <td className="px-6 py-5">
        <div className="flex items-center gap-2 text-sm font-extrabold text-gray-700">
          <Users size={15} />

          {room.max_guests}
        </div>
      </td>


      <td className="px-6 py-5">
        <RoomStatus
          active={
            room.is_active
          }
        />
      </td>


      <td className="px-6 py-5">
        {loading ? (
          <Loader2
            size={18}
            className="animate-spin"
            style={{
              color:
                "var(--primary)",
            }}
          />
        ) : (
          <div className="flex items-center gap-2">
            <ActionButton
              title="Photos"
              onClick={onPhotos}
            >
              <Images size={15} />
            </ActionButton>
<ActionButton
              title="Edit"
              onClick={
                onEdit
              }
            >
              <Pencil
                size={15}
              />
            </ActionButton>

            <ActionButton
              title={
                room.is_active
                  ? "Deactivate"
                  : "Activate"
              }
              onClick={
                onToggle
              }
            >
              {room.is_active ? (
                <PowerOff
                  size={15}
                />
              ) : (
                <Power
                  size={15}
                />
              )}
            </ActionButton>

            <ActionButton
              title="Delete"
              onClick={
                onDelete
              }
              danger
            >
              <Trash2
                size={15}
              />
            </ActionButton>
          </div>
        )}
      </td>
    </tr>
  );
}


function RoomMobileCard({
  room,
  loading,
  onPhotos,
  onEdit,
  onToggle,
  onDelete,
}) {
  return (
    <article className="p-5">
      <div className="flex gap-4">
        <RoomImage
          room={room}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-black text-gray-900">
                {
                  room.room_name
                }
              </h3>

              <p className="mt-1 text-xs font-semibold text-gray-400">
                {
                  room.room_type
                }
              </p>
            </div>

            <RoomStatus
              active={
                room.is_active
              }
            />
          </div>


          <p className="mt-4 text-lg font-black">
            SAR{" "}
            {formatMoney(
              room.price_per_night
            )}
          </p>

          <p className="text-xs font-semibold text-gray-400">
            per night
          </p>
        </div>
      </div>


      <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl bg-gray-50 p-4">
        <SmallDetail
          label="Rooms"
          value={`${room.available_rooms}/${room.total_rooms}`}
        />

        <SmallDetail
          label="Guests"
          value={
            room.max_guests
          }
        />

        <SmallDetail
          label="Bed"
          value={
            room.bed_type ||
            "N/A"
          }
        />
      </div>


      <div className="mt-5 flex gap-2">
        {loading ? (
          <Loader2
            size={19}
            className="animate-spin"
          />
        ) : (
          <>
            <button
              type="button"
              onClick={onPhotos}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-extrabold"
            >
              <Images size={14} />
              Photos
            </button>

            <button
              type="button"
              onClick={onEdit}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-extrabold"
            >
              <Pencil
                size={14}
              />
              Edit
            </button>

            <button
              type="button"
              onClick={
                onToggle
              }
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-extrabold"
            >
              {room.is_active ? (
                <PowerOff
                  size={14}
                />
              ) : (
                <Power
                  size={14}
                />
              )}

              {room.is_active
                ? "Disable"
                : "Enable"}
            </button>

            <button
              type="button"
              onClick={
                onDelete
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600"
            >
              <Trash2
                size={15}
              />
            </button>
          </>
        )}
      </div>
    </article>
  );
}


function RoomImage({
  room,
}) {
  if (room.image_url) {
    return (
      <img
        src={room.image_url}
        alt={room.room_name}
        className="h-16 w-20 shrink-0 rounded-xl object-cover"
      />
    );
  }


  return (
    <div
      className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl"
      style={{
        color:
          "var(--primary)",
        backgroundColor:
          "var(--primary-soft)",
      }}
    >
      <BedDouble
        size={25}
      />
    </div>
  );
}


function RoomStatus({
  active,
}) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-extrabold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-gray-100 text-gray-500"
      }`}
    >
      {active
        ? "Active"
        : "Inactive"}
    </span>
  );
}


function StatCard({
  title,
  value,
  text,
  icon: Icon,
}) {
  return (
    <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-gray-400">
            {title}
          </p>

          <p className="mt-3 text-2xl font-black text-gray-900">
            {value}
          </p>

          <p className="mt-1 text-xs font-bold text-gray-400">
            {text}
          </p>
        </div>

        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
          style={{
            color:
              "var(--primary)",
            backgroundColor:
              "var(--primary-soft)",
          }}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}


function ActionButton({
  title,
  onClick,
  danger = false,
  children,
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
        danger
          ? "border-red-100 bg-red-50 text-red-600 hover:bg-red-100"
          : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
      }`}
    >
      {children}
    </button>
  );
}


function Field({
  label,
  required,
  children,
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-extrabold text-gray-700">
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </span>

      {children}
    </label>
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


function SmallDetail({
  label,
  value,
}) {
  return (
    <div>
      <p className="text-[10px] font-black uppercase text-gray-400">
        {label}
      </p>

      <p className="mt-1 truncate text-xs font-extrabold text-gray-700">
        {value}
      </p>
    </div>
  );
}


function formatMoney(
  value
) {
  return Number(
    value || 0
  ).toLocaleString(
    "en-US",
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  );
}
