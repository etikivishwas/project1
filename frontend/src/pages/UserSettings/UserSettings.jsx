import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiBell,
  FiChevronDown,
  FiChevronRight,
  FiClock,
  FiGlobe,
  FiHome,
  FiLock,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiTrash2,
  FiUser,
} from "react-icons/fi";
import "./UserSettings.css";
import {
  useTranslation,
} from "react-i18next";

const API_URL = (
  import.meta.env.VITE_API_URL || ""
).replace(/\/$/, "");

const footerItems = [
  {
    labelKey: "common.home",
    path: "/userScreen",
    icon: FiHome,
  },
  {
    labelKey: "common.search",
    path: "/vendorSearch",
    icon: FiSearch,
  },
  {
    labelKey: "common.history",
    path: "/userHistory",
    icon: FiClock,
  },
  {
    labelKey: "common.account",
    path: "/userProfile",
    icon: FiUser,
  },
];

const SETTINGS_STORAGE_KEY = "tezoUserSettings";

const LANGUAGE_STORAGE_KEY =
  "tezoUserLanguage";

const languageOptions = [
  {
    value: "en",
    label: "English",
    nativeLabel: "English",
  },
  {
    value: "hi",
    label: "Hindi",
    nativeLabel: "हिन्दी",
  },
  {
    value: "te",
    label: "Telugu",
    nativeLabel: "తెలుగు",
  },
];

const getStoredLanguage = () => {
  const storedLanguage =
    localStorage.getItem(
      LANGUAGE_STORAGE_KEY
    );

  const isSupported =
    languageOptions.some(
      (language) =>
        language.value ===
        storedLanguage
    );

  return isSupported
    ? storedLanguage
    : "en";
};

const defaultSettings = {
  pushNotifications: true,
  emailUpdates: false,
  twoFactorEnabled: false,
  dataSharing: "standard",
  profileVisibility: "public",
  language: getStoredLanguage(),
};


const readStoredSettings = () => {
  const storedValue = localStorage.getItem(SETTINGS_STORAGE_KEY);

  if (!storedValue) {
    return defaultSettings;
  }

  try {
    return {
      ...defaultSettings,
      ...JSON.parse(storedValue),
    };
  } catch {
    return defaultSettings;
  }
};

const getStoredToken = () =>
  localStorage.getItem("accessToken") ||
  localStorage.getItem("token") ||
  localStorage.getItem("authToken") ||
  sessionStorage.getItem("accessToken") ||
  sessionStorage.getItem("token") ||
  "";

export default function UserSettings() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const [settings, setSettings] = useState(readStoredSettings);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      const token = getStoredToken();
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/user/settings`, {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        const result = await response.json().catch(() => ({}));
        if (response.status === 401 || response.status === 403) {
          navigate("/login", { replace: true });
          return;
        }
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Settings could not be loaded.");
        }
        setSettings((currentSettings) => ({
          ...defaultSettings,
          ...result.data,
          language:
            currentSettings.language ||
            getStoredLanguage(),
        }));
      } catch (error) {
        console.error("Settings load error:", error);
        setSaveMessage(error.message || "Settings could not be loaded.");
      } finally {
        setInitialLoading(false);
      }
    };

    loadSettings();
  }, [navigate]);

  useEffect(() => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify(settings)
    );

    const selectedLanguage =
      settings.language || "en";

    localStorage.setItem(
      LANGUAGE_STORAGE_KEY,
      selectedLanguage
    );
    document.documentElement.lang =
      selectedLanguage;
  }, [settings]);

  const handleLanguageChange = async (
    event
  ) => {
    const nextLanguage =
      event.target.value;

    const selectedLanguage =
      languageOptions.find(
        (language) =>
          language.value ===
          nextLanguage
      );

    if (!selectedLanguage) {
      setSaveMessage(
        t(
          "settings.language.unsupported"
        )
      );

      return;
    }

    try {
      await i18n.changeLanguage(
        nextLanguage
      );

      setSettings(
        (currentSettings) => ({
          ...currentSettings,
          language: nextLanguage,
        })
      );

      localStorage.setItem(
        LANGUAGE_STORAGE_KEY,
        nextLanguage
      );

      document.documentElement.lang =
        nextLanguage;

      setSaveMessage(
        i18n.t(
          "settings.language.changed",
          {
            language:
              selectedLanguage.nativeLabel,
          }
        )
      );
    } catch (languageError) {
      console.error(
        "Language change failed:",
        languageError
      );

      setSaveMessage(
        "Language could not be changed."
      );
    }
  };

  const updateSetting = async (name, value) => {
    const previousSettings = settings;
    const nextSettings = {
      ...settings,
      [name]: value,
    };

    setSettings(nextSettings);
    setSaveMessage("");

    const token = getStoredToken();

    if (!token) {
      setSaveMessage("Preference saved on this device.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/api/user/settings`, {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          [name]: value,
        }),
      });

      if (response.status === 404) {
        setSaveMessage("Preference saved on this device.");
        return;
      }

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "Preference could not be saved.");
      }

      setSaveMessage(result.message || "Preference updated.");
    } catch (requestError) {
      console.error("Settings update error:", requestError);
      setSettings(previousSettings);
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(previousSettings)
      );
      setSaveMessage(requestError.message || "Preference could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const token = getStoredToken();

    if (!token) {
      setDeleteError("Please log in again before deleting the account.");
      return;
    }

    try {
      setDeleting(true);
      setDeleteError("");

      const response = await fetch(`${API_URL}/api/user/account`, {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          password: deletePassword,
          confirmation: deleteConfirmation,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "Account could not be deleted.");
      }

      localStorage.removeItem("accessToken");
      localStorage.removeItem("token");
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
      localStorage.removeItem(
        LANGUAGE_STORAGE_KEY
      );
      sessionStorage.clear();

      navigate("/login", { replace: true });
    } catch (requestError) {
      console.error("Delete account error:", requestError);
      setDeleteError(requestError.message || "Account could not be deleted.");
    } finally {
      setDeleting(false);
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
      const accountRoutes = [
        "/userProfile",
        "/userSettings",
        "/savedProviders",
        "/helpSupport",
        "/dataSharing",
        "/profileVisibility",
      ];

      return accountRoutes.some(
        (accountPath) =>
          location.pathname.startsWith(
            accountPath
          )
      );
    }

    return location.pathname === path;
  };

  return (
    <>
      <div className="settings-page">
        <header className="settings-header">
          <button
            type="button"
            className="settings-back"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <FiArrowLeft />
          </button>
          <h1>
            {t("settings.title")}
          </h1>
          <span className="settings-header-space" />
        </header>

        <main className="settings-content">
          {initialLoading && (
            <p className="settings-save-message">
              <FiRefreshCw />
              {t("settings.loading")}
            </p>
          )}
          <section className="settings-card">
            <div className="settings-card-title">
              <FiBell />
              <h2>
                {t(
                  "settings.notifications.title"
                )}
              </h2>
            </div>

            <div className="settings-row">
              <div className="settings-row-copy">
                <strong>
                  {t(
                    "settings.notifications.push"
                  )}
                </strong>
                <span>
                  {t(
                    "settings.notifications.pushDescription"
                  )}
                </span>
              </div>
              <label className="settings-switch">
                <input
                  type="checkbox"
                  checked={settings.pushNotifications}
                  disabled={saving}
                  onChange={(event) =>
                    updateSetting("pushNotifications", event.target.checked)
                  }
                  aria-label="Enable push notifications"
                />
                <span className="settings-switch-track">
                  <span className="settings-switch-thumb" />
                </span>
              </label>
            </div>

            <div className="settings-row">
              <div className="settings-row-copy">
                <strong>
                  {t(
                    "settings.notifications.email"
                  )}
                </strong>
                <span>
                  {t(
                    "settings.notifications.emailDescription"
                  )}
                </span>
              </div>
              <label className="settings-switch">
                <input
                  type="checkbox"
                  checked={settings.emailUpdates}
                  disabled={saving}
                  onChange={(event) =>
                    updateSetting("emailUpdates", event.target.checked)
                  }
                  aria-label="Enable email updates"
                />
                <span className="settings-switch-track">
                  <span className="settings-switch-thumb" />
                </span>
              </label>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-title">
              <FiGlobe />
              <h2>
                {t("settings.language.title")}
              </h2>
            </div>

            <div className="settings-language-row">
              <div className="settings-row-copy">
                <strong>
                  {t(
                    "settings.language.appLanguage"
                  )}
                </strong>
                <span>
                  {t(
                    "settings.language.description"
                  )}
                </span>
              </div>
              <label className="settings-language-select">
                <span className="settings-visually-hidden">
                  Select application language
                </span>
                <select
                  value={
                    settings.language || "en"
                  }
                  onChange={
                    handleLanguageChange
                  }
                  aria-label="Select application language"
                >
                  {languageOptions.map(
                    (language) => (
                      <option
                        key={language.value}
                        value={language.value}
                      >
                        {language.nativeLabel}
                      </option>
                    )
                  )}
                </select>

                <FiChevronDown />
              </label>
            </div>

            <div className="settings-language-note">
              <FiGlobe />

              <span>
                {t(
                  "settings.language.savedOnDevice"
                )}
              </span>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-title">
              <FiLock />
              <h2>
                {t("settings.security.title")}
              </h2>
            </div>
            <button
              type="button"
              className="settings-link-row"
              onClick={() =>
                navigate(
                  "/userSettings/changePassword"
                )
              }
            >
              <span className="settings-row-copy">
                <strong>
                  {t(
                    "settings.security.changePassword"
                  )}
                </strong>
                <span>
                  {t(
                    "settings.security.changePasswordDescription"
                  )}
                </span>
              </span>
              <FiChevronRight />
            </button>

            <button
              type="button"
              className="settings-link-row"
              onClick={() =>
                navigate(
                  "/userSettings/twoFactorAuthentication"
                )
              }
            >
              <span className="settings-row-copy">
                <strong>
                  {t(
                    "settings.security.twoFactor"
                  )}
                </strong>
                <span>
                  {settings.twoFactorEnabled
                    ? t(
                      "settings.security.enabled"
                    )
                    : t(
                      "settings.security.disabled"
                    )}
                </span>
              </span>
              <FiChevronRight />
            </button>
          </section>

          <section className="settings-card">
            <div className="settings-card-title">
              <FiShield />
              <h2>
                {t("settings.privacy.title")}
              </h2>
            </div>

            <button
              type="button"
              className="settings-link-row"
              onClick={() => navigate("/dataSharing")}
            >
              <span className="settings-row-copy">
                <strong>
                  {t(
                    "settings.privacy.dataSharing"
                  )}
                </strong>
                <span>
                  {t(
                    "settings.privacy.dataSharingDescription"
                  )}
                </span>
              </span>
              <FiChevronRight />
            </button>

            <button
              type="button"
              className="settings-link-row"
              onClick={() => navigate("/profileVisibility")}
            >
              <span className="settings-row-copy">
                <strong>
                  {t(
                    "settings.privacy.profileVisibility"
                  )}
                </strong>
                <span>
                  {settings.profileVisibility ===
                    "public"
                    ? t("settings.privacy.public")
                    : t("settings.privacy.private")}
                </span>
              </span>
              <FiChevronRight />
            </button>
          </section>

          {saveMessage && (
            <p className="settings-save-message" role="status">
              {saving && <FiRefreshCw />}
              {saveMessage}
            </p>
          )}

          <button
            type="button"
            className="delete-account-button"
            onClick={() => {
              setDeleteError("");
              setDeleteOpen(true);
            }}
          >
            <FiTrash2 />
            <span>
              {t("settings.delete.button")}
            </span>
          </button>
        </main>
      </div>

      <div className="settings-bottom-viewport">
        <nav
          className="settings-bottom-navigation"
          aria-label="Primary navigation"
        >
          {footerItems.map(
            ({
              labelKey,
              path,
              icon: Icon,
            }) => {
              const label =
                t(labelKey);
              const active =
                isFooterActive(path);

              return (
                <button
                  type="button"
                  key={path}
                  className={`settings-nav-item ${active ? "active" : ""
                    }`}
                  aria-label={label}
                  aria-current={
                    active
                      ? "page"
                      : undefined
                  }
                  onClick={() => {
                    /*
                     * Account is active on Settings, but
                     * clicking it should still return to
                     * the main Account page.
                     */
                    if (
                      path === "/userProfile" &&
                      location.pathname !==
                      "/userProfile"
                    ) {
                      navigate("/userProfile");
                      return;
                    }

                    if (!active) {
                      navigate(path);
                    }
                  }}
                >
                  <span className="settings-nav-icon">
                    <Icon />
                  </span>

                  <span className="settings-nav-label">
                    {label}
                  </span>
                </button>
              );
            }
          )}
        </nav>
      </div>

      {deleteOpen && (
        <div
          className="delete-modal-backdrop"
          onMouseDown={() => !deleting && setDeleteOpen(false)}
        >
          <section
            className="delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <span className="delete-modal-icon">
              <FiTrash2 />
            </span>

            <h2 id="delete-account-title">Delete account?</h2>
            <p>
              This permanently removes the account and cannot be undone.
            </p>

            {deleteError && <p className="delete-modal-error">{deleteError}</p>}

            <label className="delete-modal-field">
              Current password
              <input
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.target.value)}
              />
            </label>

            <label className="delete-modal-field">
              Type DELETE to confirm
              <input
                type="text"
                autoComplete="off"
                value={deleteConfirmation}
                onChange={(event) => setDeleteConfirmation(event.target.value)}
              />
            </label>

            <div className="delete-modal-actions">
              <button
                type="button"
                className="delete-cancel"
                disabled={deleting}
                onClick={() => setDeleteOpen(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="delete-confirm"
                disabled={
                  deleting ||
                  !deletePassword ||
                  deleteConfirmation !== "DELETE"
                }
                onClick={handleDeleteAccount}
              >
                {deleting ? "Deleting..." : "Delete Account"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
