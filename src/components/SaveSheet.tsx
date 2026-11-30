'use client';

import { useEffect, useState } from 'react';
import { CITIES } from '../lib/cities';
import { SLOTS, slotEndHour } from '../lib/slots';
import { addDaysISO, torontoDateISO, torontoHour } from '../lib/time';
import type { SaveShowingPayload } from '../lib/apiTypes';

export interface SheetPrefill {
  city: string;
  date: string;
  slot: string;
}

/**
 * Bottom-sheet form for saving a planned showing. Validation mirrors the
 * server: address 3–200 chars, agent 2–80, date within the 7-day forecast
 * window, slot not already past today. The agent's name is remembered in
 * localStorage so repeat bookings are one field shorter.
 */
export function SaveSheet({ prefill, onClose, onSaved, onError }: {
  prefill: SheetPrefill;
  onClose: () => void;
  onSaved: (address: string) => void;
  onError: (message: string) => void;
}) {
  const today = torontoDateISO();
  const maxDate = addDaysISO(today, 6);
  const nowHour = torontoHour();

  const [address, setAddress] = useState('');
  const [agentName, setAgentName] = useState('');
  const [city, setCity] = useState(prefill.city);
  const [date, setDate] = useState(prefill.date);
  const [slot, setSlot] = useState(prefill.slot);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Remember the agent between bookings.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('agentName');
      if (saved) setAgentName(saved);
    } catch {
      /* private mode — fine */
    }
  }, []);

  // Escape closes the sheet.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (address.trim().length < 3 || address.trim().length > 200) errors.propertyAddress = 'Enter the property address';
    if (agentName.trim().length < 2 || agentName.trim().length > 80) errors.agentName = 'Enter your name';
    if (!date) errors.showingDate = 'Pick a date';
    else if (date < today || date > maxDate) errors.showingDate = 'Pick a date within the next 7 days';
    if (!slot) errors.timeSlot = 'Pick a time slot';
    else if (date === today && slotEndHour(slot) <= nowHour) errors.timeSlot = 'That slot has already passed today';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function submit() {
    if (!validate() || submitting) return;
    setSubmitting(true);
    try {
      window.localStorage.setItem('agentName', agentName.trim());
    } catch {
      /* ignore */
    }
    const payload: SaveShowingPayload = {
      propertyAddress: address.trim(),
      agentName: agentName.trim(),
      city,
      showingDate: date,
      timeSlot: slot as SaveShowingPayload['timeSlot'],
    };
    try {
      const res = await fetch('/api/showings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 201) {
        onSaved(address.trim());
      } else if (res.status === 400 && body.fieldErrors) {
        setFieldErrors(body.fieldErrors);
      } else {
        onError(body.message ?? 'Could not save the showing. Please try again.');
      }
    } catch {
      onError('Network problem — check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Plan a showing">
        <h2>Plan a showing</h2>
        <p className="sub">We’ll keep an eye on the forecast and flag it if the weather turns.</p>

        <div className={`field${fieldErrors.propertyAddress ? ' invalid' : ''}`}>
          <label htmlFor="address">Property address</label>
          <input
            id="address"
            type="text"
            inputMode="text"
            autoComplete="street-address"
            placeholder="e.g. 128 Maple Grove Rd"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          {fieldErrors.propertyAddress && <p className="error-text">{fieldErrors.propertyAddress}</p>}
        </div>

        <div className="field">
          <label htmlFor="city">City</label>
          <select id="city" value={city} onChange={(e) => setCity(e.target.value)}>
            {CITIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className={`field${fieldErrors.showingDate ? ' invalid' : ''}`}>
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            value={date}
            min={today}
            max={maxDate}
            onChange={(e) => setDate(e.target.value)}
          />
          {fieldErrors.showingDate && <p className="error-text">{fieldErrors.showingDate}</p>}
        </div>

        <div className={`field${fieldErrors.timeSlot ? ' invalid' : ''}`}>
          <label htmlFor="slot">Time slot</label>
          <select id="slot" value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOTS.map((s) => {
              const passed = date === today && s.end <= nowHour;
              return (
                <option key={s.id} value={s.id} disabled={passed}>
                  {s.label}
                  {passed ? ' — passed' : ''}
                </option>
              );
            })}
          </select>
          {fieldErrors.timeSlot && <p className="error-text">{fieldErrors.timeSlot}</p>}
        </div>

        <div className={`field${fieldErrors.agentName ? ' invalid' : ''}`}>
          <label htmlFor="agent">Your name</label>
          <input
            id="agent"
            type="text"
            autoComplete="name"
            placeholder="e.g. Priya Sharma"
            value={agentName}
            onChange={(e) => setAgentName(e.target.value)}
          />
          {fieldErrors.agentName && <p className="error-text">{fieldErrors.agentName}</p>}
        </div>

        <div className="sheet-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={submitting}>
            {submitting ? 'Saving…' : 'Save showing'}
          </button>
        </div>
      </div>
    </>
  );
}
