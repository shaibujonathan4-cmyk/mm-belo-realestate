// Admin panel: auth, listing CRUD, availability, booking approval

// --- AUTH ---
document.addEventListener("DOMContentLoaded", () => {
  checkSession();
  document.getElementById("login-form").addEventListener("submit", handleLogin);
  document.getElementById("logout-btn").addEventListener("click", handleLogout);
  document.getElementById("listing-form").addEventListener("submit", handleAddListing);
  document.getElementById("slot-form").addEventListener("submit", handleAddSlot);
});

async function checkSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) showDashboard();
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  const msg = document.getElementById("login-message");

  if (error) {
    msg.textContent = "Login failed: " + error.message;
    return;
  }
  showDashboard();
}

async function handleLogout(e) {
  e.preventDefault();
  await supabaseClient.auth.signOut();
  location.reload();
}

function showDashboard() {
  document.getElementById("login-section").style.display = "none";
  document.getElementById("dashboard").style.display = "block";
  document.getElementById("logout-btn").style.display = "inline";
  loadAdminListings();
  loadAdminBookings();
  populateSlotListingDropdown();
}

// --- LISTINGS ---
async function handleAddListing(e) {
  e.preventDefault();

  const photoFile = document.getElementById("l-photo").files[0];
  let photoUrl = null;

  if (photoFile) {
    const fileName = `${Date.now()}-${photoFile.name}`;
    const { data, error: uploadError } = await supabaseClient.storage
      .from("listing-photos")
      .upload(fileName, photoFile);

    if (uploadError) {
      alert("Photo upload failed: " + uploadError.message);
      return;
    }
    const { data: publicUrlData } = supabaseClient.storage.from("listing-photos").getPublicUrl(fileName);
    photoUrl = publicUrlData.publicUrl;
  }

  const newListing = {
    title: document.getElementById("l-title").value,
    description: document.getElementById("l-description").value,
    price: document.getElementById("l-price").value,
    location: document.getElementById("l-location").value,
    bedrooms: document.getElementById("l-bedrooms").value || 0,
    bathrooms: document.getElementById("l-bathrooms").value || 0,
    property_type: document.getElementById("l-type").value,
    photos: photoUrl ? [photoUrl] : []
  };

  const { error } = await supabaseClient.from("listings").insert([newListing]);
  if (error) {
    alert("Failed to save listing: " + error.message);
    return;
  }

  document.getElementById("listing-form").reset();
  loadAdminListings();
  populateSlotListingDropdown();
}

async function loadAdminListings() {
  const container = document.getElementById("admin-listings");
  const { data: listings, error } = await supabaseClient
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !listings) {
    container.innerHTML = "<p>Failed to load listings.</p>";
    return;
  }

  container.innerHTML = listings.map((l) => `
    <div class="admin-row">
      <span>${l.title} — ₦${Number(l.price).toLocaleString()} (${l.status})</span>
      <span>
        <select onchange="updateListingStatus('${l.id}', this.value)">
          <option value="available" ${l.status === "available" ? "selected" : ""}>Available</option>
          <option value="pending" ${l.status === "pending" ? "selected" : ""}>Pending</option>
          <option value="sold" ${l.status === "sold" ? "selected" : ""}>Sold</option>
        </select>
        <button class="btn-delete" onclick="deleteListing('${l.id}')">Delete</button>
      </span>
    </div>
  `).join("");
}

async function updateListingStatus(id, status) {
  await supabaseClient.from("listings").update({ status }).eq("id", id);
}

async function deleteListing(id) {
  if (!confirm("Delete this listing? This cannot be undone.")) return;
  await supabaseClient.from("listings").delete().eq("id", id);
  loadAdminListings();
  populateSlotListingDropdown();
}

// --- AVAILABILITY ---
async function populateSlotListingDropdown() {
  const dropdown = document.getElementById("slot-listing");
  const { data: listings } = await supabaseClient.from("listings").select("id, title");
  dropdown.innerHTML = (listings || []).map((l) => `<option value="${l.id}">${l.title}</option>`).join("");
}

async function handleAddSlot(e) {
  e.preventDefault();
  const listingId = document.getElementById("slot-listing").value;
  const slotTime = document.getElementById("slot-time").value;

  const { error } = await supabaseClient.from("availability").insert([{
    listing_id: listingId,
    slot_time: new Date(slotTime).toISOString(),
    is_booked: false
  }]);

  if (error) {
    alert("Failed to add slot: " + error.message);
    return;
  }
  document.getElementById("slot-form").reset();
  alert("Slot added!");
}

// --- BOOKINGS ---
async function loadAdminBookings() {
  const container = document.getElementById("admin-bookings");

  const { data: bookings, error } = await supabaseClient
    .from("bookings")
    .select("*, listings(title), availability(slot_time)")
    .order("created_at", { ascending: false });

  if (error || !bookings || bookings.length === 0) {
    container.innerHTML = "<p>No booking requests yet.</p>";
    return;
  }

  container.innerHTML = bookings.map((b) => {
    const slotDate = b.availability ? new Date(b.availability.slot_time).toLocaleString() : "N/A";
    return `
      <div class="admin-row">
        <span>
          <strong>${b.client_name}</strong> (${b.client_phone})<br/>
          ${b.listings ? b.listings.title : "Unknown listing"} — ${slotDate}<br/>
          Status: <strong style="text-transform:capitalize;">${b.status}</strong>
        </span>
        <span>
          ${b.status === "pending" ? `
            <button class="btn-approve" onclick="handleBookingDecision('${b.id}', '${b.availability_id}', 'approved')">Approve</button>
            <button class="btn-decline" onclick="handleBookingDecision('${b.id}', '${b.availability_id}', 'declined')">Decline</button>
          ` : ""}
        </span>
      </div>
    `;
  }).join("");
}

async function handleBookingDecision(bookingId, availabilityId, decision) {
  await supabaseClient.from("bookings").update({ status: decision }).eq("id", bookingId);

  // Mark the slot as booked only if approved
  if (decision === "approved") {
    await supabaseClient.from("availability").update({ is_booked: true }).eq("id", availabilityId);
  }

  loadAdminBookings();
}