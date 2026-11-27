'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { MapPin, ExternalLink } from 'lucide-react';
import { parseGoogleMapsCoords, type ResolvedWeddingPayload } from '@re/shared';

const MiniMap = dynamic(() => import('./MiniMap'), {
  ssr: false,
  loading: () => (
    <div
      className="mb-3.5 grid h-48 w-full place-items-center rounded-2xl border text-xs"
      style={{
        borderColor: 'color-mix(in srgb, var(--champagne) 35%, transparent)',
        backgroundColor: 'color-mix(in srgb, var(--bg-cream) 70%, transparent)',
        color: 'var(--taupe)',
      }}
    >
      جارٍ تحميل الخريطة التفاعلية...
    </div>
  ),
});

interface ScheduleSectionProps {
  wedding: ResolvedWeddingPayload;
  previewMode?: boolean;
}

export function ScheduleSection({
  wedding,
  previewMode = false,
}: ScheduleSectionProps): React.JSX.Element | null {
  const { sectionVisibility, effectiveFeatures, contentConfig } = wedding;
  if (!sectionVisibility.schedule) return null;

  const scheduleItems = contentConfig.schedule ?? [];
  const parsedCoords = parseGoogleMapsCoords(wedding.googleMapsUrl);
  const lat = wedding.venueLat ?? parsedCoords?.lat ?? null;
  const lng = wedding.venueLng ?? parsedCoords?.lng ?? null;

  const showMap =
    sectionVisibility.scheduleMapEmbed &&
    effectiveFeatures.interactiveMap &&
    lat !== null &&
    lng !== null;

  return (
    <motion.section
      initial={previewMode ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55 }}
      className="silk-card schedule-card"
      aria-label="تفاصيل اليوم والموقع"
    >
      <h2 className="section-heading">
        {contentConfig.scheduleHeading || 'برنامج الحفل والموقع'}
      </h2>

      {sectionVisibility.scheduleTimeline && scheduleItems.length > 0 && (
        <div className="schedule-timeline">
          {scheduleItems.map((item) => (
            <div key={item.id} className="timeline-item">
              <span className="timeline-time">{item.time}</span>
              <h3 className="timeline-title">{item.title}</h3>
              {item.desc && <p className="timeline-desc">{item.desc}</p>}
            </div>
          ))}
        </div>
      )}

      {sectionVisibility.scheduleVenueCard && (
        <div className="venue-summary-box">
          <MapPin
            className="h-6 w-6 shrink-0"
            style={{ color: 'var(--caramel)' }}
            aria-hidden="true"
          />
          <div>
            <h3 className="detail-venue-name">{wedding.venueName}</h3>
            <p className="detail-venue-area">{wedding.venueArea}</p>
          </div>
        </div>
      )}

      {showMap && (
        <MiniMap
          lat={lat}
          lng={lng}
          venueName={wedding.venueName}
          venueArea={wedding.venueArea}
          googleMapsUrl={wedding.googleMapsUrl}
        />
      )}

      <a
        className="champagne-btn champagne-btn-full"
        href={wedding.googleMapsUrl || '#'}
        target={previewMode ? undefined : '_blank'}
        rel={previewMode ? undefined : 'noopener noreferrer'}
        onClick={(e) => {
          if (previewMode) e.preventDefault();
        }}
      >
        <span>افتح الموقع على خرائط جوجل</span>
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </motion.section>
  );
}
