import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiHeart,
  FiHome,
  FiMapPin,
  FiMessageSquare,
  FiRefreshCw,
  FiSearch,
  FiStar,
  FiUser,
} from "react-icons/fi";
import "./savedProviders.css";

const API_URL = (
  import.meta.env.VITE_API_URL || ""
).replace(/\/$/, "");

const footerItems = [
  {
    label: "Home",
    path: "/userScreen",
    icon: FiHome,
  },
  {
    label: "Search",
    path: "/vendorSearch",
    icon: FiSearch,
  },
  {
    label: "History",
    path: "/userHistory",
    icon: FiClock,
  },
  {
    label: "Account",
    path: "/userProfile",
    icon: FiUser,
  },
];

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("accessToken") ||
  sessionStorage.getItem("token") ||
  sessionStorage.getItem(
    "accessToken"
  ) ||
  "";

const safeJson = async (response) => {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
};

const getImageUrl = (imagePath) => {
  if (
    typeof imagePath !== "string" ||
    !imagePath.trim()
  ) {
    return null;
  }

  const normalizedPath =
    imagePath.trim();

  if (
    normalizedPath.startsWith(
      "http://"
    ) ||
    normalizedPath.startsWith(
      "https://"
    ) ||
    normalizedPath.startsWith(
      "blob:"
    ) ||
    normalizedPath.startsWith(
      "data:"
    )
  ) {
    return normalizedPath;
  }

  return `${API_URL}${normalizedPath.startsWith("/")
      ? ""
      : "/"
    }${normalizedPath}`;
};

function VendorImage({
  vendor,
  className,
}) {
  const [failed, setFailed] =
    useState(false);

  const imageValue =
    vendor.imageUrl ??
    vendor.image_url ??
    "";

  const imageUrl =
    getImageUrl(imageValue);

  const initial =
    String(vendor.name || "V")
      .trim()
      .charAt(0)
      .toUpperCase() || "V";

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!imageUrl || failed) {
    return (
      <div
        className={`${className} vendor-image-placeholder`}
        aria-label={`${vendor.name} image unavailable`}
      >
        <span>{initial}</span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={vendor.name || "Vendor"}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() =>
        setFailed(true)
      }
    />
  );
}

const normalizeVendor = (vendor) => ({
  ...vendor,

  id: Number(vendor.id),

  serviceType:
    vendor.serviceType ??
    vendor.service_type ??
    "Local services",

  isVerified: Boolean(
    vendor.isVerified ??
    vendor.is_verified
  ),

  isPremium: Boolean(
    vendor.isPremium ??
    vendor.is_premium
  ),

  imageUrl:
    vendor.imageUrl ??
    vendor.image_url ??
    (vendor.id
      ? `/api/images/vendors/${vendor.id}/main`
      : ""),
});

export default function SavedProviders() {
  const navigate = useNavigate();
  const location = useLocation();

  const [vendors, setVendors] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [removingId, setRemovingId] =
    useState(null);

  const fetchSavedProviders =
    useCallback(async () => {
      const token = getToken();

      if (!token) {
        navigate("/login");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/user/saved-providers`,
          {
            headers: {
              Accept:
                "application/json",

              Authorization:
                `Bearer ${token}`,
            },
          }
        );

        const result =
          await safeJson(response);

        if (
          !response.ok ||
          !result.success
        ) {
          throw new Error(
            result.message ||
            "Failed to load saved providers."
          );
        }

        const savedVendors =
          Array.isArray(result.data)
            ? result.data.map(
              normalizeVendor
            )
            : [];

        setVendors(savedVendors);
      } catch (requestError) {
        console.error(
          "Saved providers error:",
          requestError
        );

        setError(
          requestError.message ||
          "Unable to load saved providers."
        );
      } finally {
        setLoading(false);
      }
    }, [navigate]);

  useEffect(() => {
    fetchSavedProviders();
  }, [fetchSavedProviders]);

  const openVendor = (vendor) => {
    navigate(`/vendor/${vendor.id}`, {
      state: {
        vendorPreview: vendor,
      },
    });
  };

  const removeSavedProvider =
    async (vendor) => {
      const token = getToken();

      if (!token) {
        navigate("/login");
        return;
      }

      try {
        setRemovingId(vendor.id);
        setError("");

        const response = await fetch(
          `${API_URL}/api/user/saved-providers/${vendor.id}`,
          {
            method: "DELETE",

            headers: {
              Accept:
                "application/json",

              Authorization:
                `Bearer ${token}`,
            },
          }
        );

        const result =
          await safeJson(response);

        if (
          !response.ok ||
          !result.success
        ) {
          throw new Error(
            result.message ||
            "Failed to remove the saved provider."
          );
        }

        setVendors((current) =>
          current.filter(
            (item) =>
              Number(item.id) !==
              Number(vendor.id)
          )
        );
      } catch (requestError) {
        setError(
          requestError.message ||
          "Unable to remove the saved provider."
        );
      } finally {
        setRemovingId(null);
      }
    };

  const contactVendor = (vendor) => {
    const normalizedNumber = String(
      vendor.whatsapp ||
      vendor.phone ||
      ""
    ).replace(/\D/g, "");

    if (normalizedNumber) {
      const internationalNumber =
        normalizedNumber.length === 10
          ? `91${normalizedNumber}`
          : normalizedNumber;

      window.open(
        `https://wa.me/${internationalNumber}`,
        "_blank",
        "noopener,noreferrer"
      );

      return;
    }

    if (vendor.phone) {
      window.location.href =
        `tel:${vendor.phone}`;
    }
  };

  const isFooterActive = (path) => {
    if (path === "/vendorSearch") {
      return location.pathname.startsWith(
        "/vendorSearch"
      );
    }

    if (path === "/userHistory") {
      return location.pathname.startsWith(
        "/userHistory"
      );
    }

    if (path === "/userProfile") {
      return [
        "/userProfile",
        "/savedProviders",
        "/userSettings",
        "/helpSupport",
      ].some((accountPath) =>
        location.pathname.startsWith(
          accountPath
        )
      );
    }

    return (
      location.pathname === path
    );
  };

  return (
    <>
      <div className="saved-providers-page">
        <header className="saved-providers-header">
          <button
            type="button"
            className="saved-providers-back"
            onClick={() =>
              navigate("/userScreen")
            }
            aria-label="Return to home"
          >
            <FiArrowLeft />
          </button>

          <div className="saved-providers-brand">
            <span className="saved-logo">
              <img
                src="/LOGO.svg"
                alt="TEDOBIZ"
              />
            </span>

            <div className="saved-brand-copy">

              <small>
                TEDOBIZ ACCOUNT
              </small>

              <strong>
                Saved Providers
              </strong>

            </div>
          </div>

          <span className="saved-header-spacer" />
        </header>

        <main className="saved-providers-content">
          <section className="saved-providers-intro">
            <span className="saved-intro-icon">
              <FiHeart
                fill="currentColor"
              />
            </span>

            <div>
              <h1>Your Favourites</h1>

              <p>
                Providers saved for quick
                access and future bookings.
              </p>
            </div>

            {!loading && (
              <strong className="saved-provider-count">
                {vendors.length}
              </strong>
            )}
          </section>

          {loading && (
            <div
              className="saved-vendor-grid"
              aria-label="Loading saved providers"
            >
              {[1, 2, 3, 4].map(
                (item) => (
                  <div
                    className="vendor-card vendor-skeleton"
                    key={item}
                  >
                    <div className="skeleton skeleton-image" />
                    <div className="skeleton skeleton-line" />
                    <div className="skeleton skeleton-line short" />
                  </div>
                )
              )}
            </div>
          )}

          {!loading && error && (
            <div className="saved-providers-state error">
              <span>
                <FiRefreshCw />
              </span>

              <h2>
                Favourites could not be
                loaded
              </h2>

              <p>{error}</p>

              <button
                type="button"
                onClick={
                  fetchSavedProviders
                }
              >
                Try again
              </button>
            </div>
          )}

          {!loading &&
            !error &&
            vendors.length === 0 && (
              <div className="saved-providers-state">
                <span>
                  <FiHeart />
                </span>

                <h2>
                  No favourites yet
                </h2>

                <p>
                  Tap the heart on a vendor
                  card to save the provider
                  here.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      "/vendorSearch"
                    )
                  }
                >
                  Find providers
                </button>
              </div>
            )}

          {!loading &&
            !error &&
            vendors.length > 0 && (
              <section className="saved-vendor-grid">
                {vendors.map((vendor) => (
                  <article
                    className="vendor-card"
                    key={vendor.id}
                    role="link"
                    tabIndex={0}
                    onClick={() =>
                      openVendor(vendor)
                    }
                    onKeyDown={(event) => {
                      if (
                        event.key ===
                        "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault();
                        openVendor(vendor);
                      }
                    }}
                  >
                    <VendorImage
                      vendor={vendor}
                      className="vendor-image"
                    />

                    <button
                      type="button"
                      className="save-provider-button saved"
                      onClick={(event) => {
                        event.stopPropagation();
                        removeSavedProvider(
                          vendor
                        );
                      }}
                      disabled={
                        removingId ===
                        vendor.id
                      }
                      aria-label={`Remove ${vendor.name} from favourites`}
                    >
                      {removingId ===
                        vendor.id ? (
                        <FiRefreshCw className="saved-button-spinner" />
                      ) : (
                        <FiHeart
                          fill="currentColor"
                        />
                      )}
                    </button>

                    <div className="vendor-name-row">
                      <h3>
                        {vendor.name}
                      </h3>

                      <span className="rating">
                        <FiStar />

                        {Number(
                          vendor.rating || 0
                        ).toFixed(1)}
                      </span>
                    </div>

                    {vendor.isVerified ? (
                      <span className="verified-label">
                        <FiCheckCircle />
                        TEDO VERIFIED
                      </span>
                    ) : (
                      <span className="vendor-location">
                        <FiMapPin />

                        {vendor.city ||
                          "Nearby"}
                      </span>
                    )}

                    <div className="vendor-actions">
                      <button
                        type="button"
                        className="contact-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          contactVendor(vendor);
                        }}
                      >
                        <FiMessageSquare />
                        Contact
                      </button>

                      <button
                        type="button"
                        className="book-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openVendor(vendor);
                        }}
                      >
                        Book
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}
        </main>
      </div>

      <div className="saved-bottom-viewport">
        <nav
          className="saved-bottom-navigation"
          aria-label="Primary navigation"
        >
          {footerItems.map(
            ({
              label,
              path,
              icon: Icon,
            }) => {
              const active =
                isFooterActive(path);

              return (
                <button
                  type="button"
                  key={path}
                  className={`saved-nav-item ${active ? "active" : ""
                    }`}
                  aria-label={label}
                  aria-current={
                    active
                      ? "page"
                      : undefined
                  }
                  onClick={() => {
                    if (
                      path ===
                      "/userProfile" &&
                      location.pathname !==
                      "/userProfile"
                    ) {
                      navigate(
                        "/userProfile"
                      );
                      return;
                    }

                    if (!active) {
                      navigate(path);
                    }
                  }}
                >
                  <span className="saved-nav-icon">
                    <Icon />
                  </span>

                  <span className="saved-nav-label">
                    {label}
                  </span>
                </button>
              );
            }
          )}
        </nav>
      </div>
    </>
  );
}