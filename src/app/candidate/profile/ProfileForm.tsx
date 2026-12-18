"use client";

import { useActionState, useState, type ReactNode } from "react";
import { MapPin, Phone } from "lucide-react";
import { updateProfileAction, type ProfileState } from "./actions";

type Props = {
  name: string;
  profile: {
    phone: string | null;
    location: string | null;
    headline: string | null;
    bio: string | null;
  };
  children?: ReactNode; // extra cards shown in the right column
};

const initialState: ProfileState = {};

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

function initials(name: string) {
  const letters = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return letters || "?";
}

export default function ProfileForm({ name, profile, children }: Props) {
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    initialState
  );

  // Kept in state so the preview card updates while the user types
  const [headline, setHeadline] = useState(profile.headline ?? "");
  const [location, setLocation] = useState(profile.location ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Left: the form */}
      <form
        action={formAction}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 lg:col-span-2"
      >
        <div>
          <h2 className="text-lg font-semibold">Basic information</h2>
          <p className="text-sm text-muted">
            Keep it short and specific. Employers read this first.
          </p>
        </div>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Headline
          <input
            name="headline"
            type="text"
            maxLength={120}
            placeholder="e.g. Full Stack Developer"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className={inputClass}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Location
            <input
              name="location"
              type="text"
              maxLength={100}
              placeholder="City, Country"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Phone
            <input
              name="phone"
              type="tel"
              maxLength={30}
              placeholder="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-sm font-medium">
          About you
          <textarea
            name="bio"
            rows={8}
            maxLength={2000}
            placeholder="Tell employers who you are"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={inputClass}
          />
          <span className="self-end text-xs font-normal text-muted">
            {bio.length}/2000
          </span>
        </label>

        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.success && (
          <p className="text-sm text-green-600">Profile saved.</p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center self-start rounded-lg bg-brand px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-hover disabled:opacity-50"
        >
          {pending ? "Saving..." : "Save changes"}
        </button>
      </form>

      {/* Right: preview + extra cards */}
      <div className="flex flex-col gap-6">
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="mb-4 text-lg font-semibold">What employers see</h2>

          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-ink">
              {initials(name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium">{name}</p>
              <p className="truncate text-sm text-muted">
                {headline || "Your headline appears here"}
              </p>
            </div>
          </div>

          <ul className="mt-4 flex flex-col gap-2 text-sm text-muted">
            <li className="flex items-center gap-2">
              <MapPin size={14} />
              {location || "No location yet"}
            </li>
            <li className="flex items-center gap-2">
              <Phone size={14} />
              {phone || "No phone yet"}
            </li>
          </ul>

          <p className="mt-4 line-clamp-6 whitespace-pre-line border-t border-line pt-4 text-sm">
            {bio || (
              <span className="text-muted">
                Your short introduction appears here.
              </span>
            )}
          </p>
        </section>

        {children}
      </div>
    </div>
  );
}