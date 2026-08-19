// Fetch and render listings from Supabase

async function fetchListings(filters = {}) {
  let query = supabaseClient.from("listings").select("*").order("created_at", { ascending: false });

  if (filters.location) query = query.ilike("location", `%${filters.location}%`);
  if (filters.minPrice) query = query.gte("price", filters.minPrice);
  if (filters.maxPrice) query = query.lte("price", filters.maxPrice);
  if (filters.bedrooms) query = query.eq("bedrooms", filters.bedrooms);
  if (filters.propertyType) query = query.eq("property_type", filters.propertyType);

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching listings:", error);
    return [];
  }
  return data;
}

function renderListingCard(listing) {
  const photo = listing.photos && listing.photos.length > 0
    ? listing.photos[0]
    : "icons/icon-512.png";

  return `
    <a href="listing-detail.html?id=${listing.id}" class="listing-card">
      <img src="${photo}" alt="${listing.title}" />
      <div class="listing-card-body">
        <h3>${listing.title}</h3>
        <p class="listing-price">₦${Number(listing.price).toLocaleString()}</p>
        <p>${listing.location || ""} · ${listing.bedrooms || 0} bed</p>
        <p style="color:#888;font-size:0.85rem;text-transform:capitalize;">${listing.status}</p>
      </div>
    </a>
  `;
}

async function loadFeaturedListings() {
  const container = document.getElementById("featured-listings");
  if (!container) return;

  const listings = await fetchListings();
  const featured = listings.slice(0, 6); // show first 6 on homepage

  container.innerHTML = featured.length
    ? featured.map(renderListingCard).join("")
    : "<p>No listings available yet.</p>";
}

async function loadAllListings(filters = {}) {
  const container = document.getElementById("all-listings");
  if (!container) return;

  const listings = await fetchListings(filters);

  container.innerHTML = listings.length
    ? listings.map(renderListingCard).join("")
    : "<p>No listings match your search.</p>";
}

// Auto-run on homepage
document.addEventListener("DOMContentLoaded", () => {
  loadFeaturedListings();
});