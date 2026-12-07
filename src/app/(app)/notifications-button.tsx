import { Bell } from "lucide-react";

const panelId = "notifications-panel";

export function NotificationsButton() {
  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        aria-label="Notifications"
        className="rounded-full p-2 text-brand-espresso transition-colors hover:bg-brand-espresso/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
      >
        <Bell className="size-5" aria-hidden />
      </button>

      <div
        id={panelId}
        popover="auto"
        aria-labelledby={`${panelId}-heading`}
        className="inset-auto top-18 right-4 m-0 p-0 w-80 max-w-[calc(100vw-2rem)] rounded-md border border-brand-espresso/10 bg-surface-white text-brand-espresso shadow-lg lg:right-10"
      >
        <h2
          id={`${panelId}-heading`}
          className="border-b border-brand-espresso/10 px-4 py-3 font-medium"
        >
          Notifications
        </h2>
        <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-surface-cream">
            <Bell className="size-5 text-brand-brown" aria-hidden />
          </span>
          <p className="font-medium">No notifications yet</p>
          <p className="text-sm text-brand-brown">
            Alerts such as low stock will show up here.
          </p>
        </div>
      </div>
    </>
  );
}
