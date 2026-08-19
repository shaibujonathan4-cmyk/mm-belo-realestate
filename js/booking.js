// Handles listing detail rendering + booking flow

function getListingIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
}

async function loadListingDetail() {
  const container = document.getElementById("listing-detail");
  const listingId = getListingIdFromURL();

  if (!listingId) {
    container.innerHTML = "<p>Listing not found.</p>";
    return;
  }

  const { data: listing, error } = await supabaseClient
    .from("listings")
    .select("*")
    .eq("id", listingId)
    .single();

  if (error || !listing) {
    container.innerHTML = "<p>Listing not found.</p>";
    return;
  }

  const photo = listing.photos && listing.photos.length > 0
    ? listing.photos[0]
    : "icons/icon-512.png";

  container.innerHTML = `
    <img src="${photo}" alt="${listing.title}" />
    <h1>${listing.title}</h1>
    <p class="listing-price">₦${Number(listing.price).toLocaleString()}</p>
    <p>${listing.location || ""} · ${listing.bedrooms || 0} bed · ${listing.bathrooms || 0} bath</p>
    <p style="text-transform:capitalize;color:#888;">${listing.status}</p>
    <p style="margin-top:1rem;">${listing.description || ""}</p>
  `;

  loadAvailableSlots(listingId);
}

async function loadAvailableSlots(listingId) {
  const container = document.getElementById("slots-container");

  const { data: slots, error } = await supabaseClient
    .from("availability")
    .select("*")
    .eq("listing_id", listingId)
    .eq("is_booked", false)
    .gte("slot_time", new Date().toISOString())
    .order("slot_time", { ascending: true });

  if (error || !slots || slots.length === 0) {
    container.innerHTML = "<p>No available slots right now. Please check back later.</p>";
    return;
  }

  container.innerHTML = slots.map((slot) => {
    const date = new Date(slot.slot_time);
    const label = date.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    return `<button type="button" class="slot-btn" data-slot-id="${slot.id}">${label}</button>`;
  }).join("");

  document.querySelectorAll(".slot-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".slot-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      document.getElementById("selected-slot-id").value = btn.dataset.slotId;
      document.getElementById("booking-form").style.display = "flex";
    });
  });
}

async function submitBooking(e) {
  e.preventDefault();
  const listingId = getListingIdFromURL();
  const slotId = document.getElementById("selected-slot-id").value;
  const messageEl = document.getElementById("booking-message");

  if (!slotId) {
    messageEl.textContent = "Please select a time slot first.";
    return;
  }

  const booking = {
    listing_id: listingId,
    availability_id: slotId,
    client_name: document.getElementById("client-name").value,
    client_phone: document.getElementById("client-phone").value,
    client_email: document.getElementById("client-email").value,
    status: "pending"
  };

  const { error } = await supabaseClient.from("bookings").insert([booking]);

  if (error) {
    messageEl.textContent = "Something went wrong. Please try again.";
    console.error(error);
    return;
  }

  messageEl.textContent = "Viewing request sent! MM Belo will confirm shortly.";
  document.getElementById("booking-form").reset();
  document.getElementById("booking-form").style.display = "none";
}

document.addEventListener("DOMContentLoaded", () => {
  loadListingDetail();
  document.getElementById("booking-form").addEventListener("submit", submitBooking);
});