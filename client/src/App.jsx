import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [longUrl, setLongUrl] = useState("");
  const [shortUrl, setShortUrl] = useState("");
  const [clicks, setClicks] = useState(0);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load session history on mount
  useEffect(() => {
    const saved = localStorage.getItem("urlHistory");
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  // Poll clicks for current short URL every 2 seconds
  useEffect(() => {
    if (!shortUrl) return;

    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`http://localhost:5000/stats/${encodeURIComponent(shortUrl)}`);
        setClicks(res.data.clicks);
      } catch (err) {
        console.error("Error fetching clicks:", err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [shortUrl]);

  // Poll clicks for history URLs every 5 seconds
  useEffect(() => {
    if (history.length === 0) return;

    const interval = setInterval(async () => {
      try {
        const updatedHistory = await Promise.all(
          history.map(async (item) => {
            const res = await axios.get(`http://localhost:5000/stats/${encodeURIComponent(item.shortUrl)}`);
            return { ...item, clicks: res.data.clicks };
          })
        );
        setHistory(updatedHistory);
        localStorage.setItem("urlHistory", JSON.stringify(updatedHistory));
      } catch (err) {
        console.error("Error updating history clicks:", err);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [history]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setShortUrl("");
    setClicks(0);
    setLoading(true);

    try {
      const res = await axios.post("http://localhost:5000/shorten", { longUrl });
      const newEntry = {
        longUrl,
        shortUrl: res.data.shortUrl,
        clicks: res.data.clicks
      };

      setShortUrl(res.data.shortUrl);
      setClicks(res.data.clicks);

      const updatedHistory = [newEntry, ...history];
      setHistory(updatedHistory);
      localStorage.setItem("urlHistory", JSON.stringify(updatedHistory));
    } catch (err) {
      console.error(err);
      setError("Something went wrong! Check your server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🔗 URL Shortener</h1>
      <form onSubmit={handleSubmit}>
        <input
          type="url"
          placeholder="Enter a long URL"
          value={longUrl}
          onChange={(e) => setLongUrl(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Generating..." : "Shorten URL"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {shortUrl && (
        <p className="result">
          Short URL:{" "}
          <a
            href={shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setClicks(clicks + 1)} // Optimistic UI update
          >
            {shortUrl}
          </a>{" "}
          (Clicks: {clicks})
        </p>
      )}

      {history.length > 0 && (
        <div className="history">
          <h3>Previously Shortened URLs:</h3>
          <ul>
            {history.map((item, index) => (
              <li key={index}>
                <a
                  href={item.shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    // Optimistically increment clicks in history
                    const updatedHistory = [...history];
                    updatedHistory[index].clicks += 1;
                    setHistory(updatedHistory);
                    localStorage.setItem("urlHistory", JSON.stringify(updatedHistory));
                  }}
                >
                  {item.shortUrl}
                </a>{" "}
                → {item.longUrl} (Clicks: {item.clicks})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default App;
