const clientId = "49ef172d23e54a20ac63c24ff4dc420e";
const redirectUri = "http://127.0.0.1:3000/";
const api = "https://api.spotify.com/v1";
let accessToken;

function randomString() {
  const bytes = crypto.getRandomValues(new Uint8Array(48));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

async function makeChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function request(url, options = {}) {
  const token = await Spotify.getAccessToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    }
  });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Spotify error: ${response.status} ${details}`);
}
  return response.json();
}

const Spotify = {
  async getAccessToken() {
    if (accessToken) return accessToken;

    const code = new URLSearchParams(window.location.search).get("code");
    const verifier = sessionStorage.getItem("verifier");

    if (code && verifier) {
      window.history.replaceState({}, "", "/");
      sessionStorage.removeItem("verifier");
      const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          code_verifier: verifier
        })
      });
      const data = await response.json();
      if (!data.access_token) throw new Error("Login failed");
      accessToken = data.access_token;
      window.setTimeout(() => (accessToken = ""), data.expires_in * 1000);
      return accessToken;
    }

    const newVerifier = randomString();
    sessionStorage.setItem("verifier", newVerifier);
    const params = new URLSearchParams({
      client_id: clientId,
      response_type: "code",
      redirect_uri: redirectUri,
      scope: "playlist-modify-public",
      code_challenge_method: "S256",
      code_challenge: await makeChallenge(newVerifier)
    });
    window.location = `https://accounts.spotify.com/authorize?${params}`;
    return new Promise(() => {});
  },

  async search(term) {
    if (!term || !term.trim()) return [];
    sessionStorage.setItem("term", term);
    const data = await request(
      `${api}/search?type=track&limit=10&q=${encodeURIComponent(term)}`
    );
    if (!data.tracks) return [];
    return data.tracks.items.map(track => ({
      id: track.id,
      uri: track.uri,
      name: track.name,
      artist: track.artists[0].name,
      album: track.album.name,
      image: track.album.images[0]?.url
    }));
  },

  async savePlaylist(name, trackUris) {
    if (!name || !trackUris.length) return;
    const playlist = await request(`${api}/me/playlists`, {
      method: "POST",
      body: JSON.stringify({ name })
    });
    return request(`${api}/playlists/${playlist.id}/items`, {
      method: "POST",
      body: JSON.stringify({ uris: trackUris })
    });
  }
};

export default Spotify;