'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { ResolvedWeddingPayload } from '@re/shared';

interface NotesSectionProps {
  wedding: ResolvedWeddingPayload;
  previewMode?: boolean;
}

const NOTE_ICONS: Record<string, string> = {
  sparkles: '✨',
  camera: '📸',
  heart: '🤍',
  ring: '💍',
  music: '🎶',
  clock: '🕰️',
};

export function NotesSection({
  wedding,
  previewMode = false,
}: NotesSectionProps): React.JSX.Element | null {
  const { sectionVisibility, contentConfig } = wedding;
  const notes = contentConfig.notes ?? [];

  if (!sectionVisibility.notes || notes.length === 0) {
    return null;
  }

  return (
    <motion.section
      initial={previewMode ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55 }}
      className="silk-card notes-card"
      aria-label="ملاحظات للضيوف"
    >
      <h2 className="section-heading">
        {contentConfig.notesHeading || 'همسة محبة لضيوفنا'}
      </h2>

      <ul className="notes-list">
        {notes.map((note) => (
          <li key={note.id} className="note-item">
            <span className="shrink-0 text-base" aria-hidden="true">
              {NOTE_ICONS[note.icon] || '🤍'}
            </span>
            <span>{note.text}</span>
          </li>
        ))}
      </ul>
    </motion.section>
  );
}
