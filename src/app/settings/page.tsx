import Navbar from "@/components/Navbar/Navbar";
import "./settings.css";

export default function SettingsPage() {
  return (
    <main className="settings-page">
      <Navbar />
      <section className="settings-content">
        <h1>Settings</h1>
        <div className="settings-panel">
          <h2>Appearance</h2>
          <p>
            Switch between light and dark themes using the theme control in the
            navigation bar. Your preference is saved to your account and used
            across the application.
          </p>
        </div>
      </section>
    </main>
  );
}
