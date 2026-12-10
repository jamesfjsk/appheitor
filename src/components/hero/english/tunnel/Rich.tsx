import React from 'react';
import { thingSrc } from './LessonArt';

/** As figuras da conta da balança viram a gema e a pepita do jogo, em vez de emoji do sistema. */
const PIC: Record<string, string> = { '🔷': 'gema', '🔶': 'ouro' };

export const Rich: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(🔷|🔶)/u).map((part, i) => (PIC[part] ? <img key={i} src={thingSrc(PIC[part])} alt={PIC[part]} className="tn-pic" draggable={false} /> : part))}
  </>
);
