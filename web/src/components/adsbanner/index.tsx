
import { useEffect, useState } from "react";
import "./adsbanner.css";

const ads = [
  {
    name: "Promo Grab November!",
    description: "Nikmati promo menarik hingga Rp100.000.",
    image: "/images/grab-promo.jpg",
    websiteUrl: "https://www.grab.com/id/",
  },
  {
    name: "Promo Kuliner Sanur",
    description: "Temukan makanan dan minuman favoritmu.",
    image: "/images/kuliner-promo.jpg",
    websiteUrl: "https://www.google.com/maps/search/restoran+sanur/",
  },
  {
    name: "Promo Penginapan Bali",
    description: "Temukan penginapan nyaman di Bali.",
    image: "/images/hotel-promo.jpg",
    websiteUrl: "https://www.booking.com/",
  },
];

function AdBanner() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % ads.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, []);

  const activeAd = ads[activeIndex];

  const handleAdClick = () => {
    window.open(activeAd.websiteUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="home-ad-container">
      <button
        type="button"
        className="home-ad-card"
        onClick={handleAdClick}
        aria-label={`Lihat iklan ${activeAd.name}`}
      >
        <img
          key={activeAd.image}
          src={activeAd.image}
          alt={activeAd.name}
          className="home-ad-image"
        />

        <div className="home-ad-content">
          <span className="home-ad-label">IKLAN</span>
          <h3>{activeAd.name}</h3>
          <p>{activeAd.description}</p>
        </div>

        <div className="home-ad-arrow" aria-hidden="true">
          ›
        </div>
      </button>

      <div className="home-ad-indicators">
        {ads.map((ad, index) => (
          <span
            key={ad.name}
            className={`home-ad-dot ${
              index === activeIndex ? "active" : ""
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default AdBanner;
