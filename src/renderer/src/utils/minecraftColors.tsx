import React from 'react';

const COLOR_MAP: Record<string, string> = {
  '0': '#000000',
  '1': '#0000AA',
  '2': '#00AA00',
  '3': '#00AAAA',
  '4': '#AA0000',
  '5': '#AA00AA',
  '6': '#FFAA00',
  '7': '#AAAAAA',
  '8': '#555555',
  '9': '#5555FF',
  'a': '#55FF55',
  'b': '#55FFFF',
  'c': '#FF5555',
  'd': '#FF55FF',
  'e': '#FFFF55',
  'f': '#FFFFFF',
};

const FORMAT_MAP: Record<string, string> = {
  'l': 'font-weight: bold;',
  'm': 'text-decoration: line-through;',
  'n': 'text-decoration: underline;',
  'o': 'font-style: italic;',
};

export const renderMinecraftText = (text: string) => {
  if (!text.includes('§')) {
    return <span>{text}</span>;
  }

  const parts = text.split('§');
  const result: React.ReactNode[] = [];
  
  // The first part is before any color code
  if (parts[0]) {
    result.push(<span key="start">{parts[0]}</span>);
  }

  let currentColor = '';
  let currentFormats: string[] = [];

  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    if (part.length === 0) continue;

    const code = part[0].toLowerCase();
    const content = part.substring(1);

    if (COLOR_MAP[code]) {
      currentColor = COLOR_MAP[code];
      currentFormats = []; // Colors reset formats in Minecraft
    } else if (FORMAT_MAP[code]) {
      currentFormats.push(code);
    } else if (code === 'r') {
      currentColor = '';
      currentFormats = [];
    }

    if (content) {
      const style: React.CSSProperties = {};
      if (currentColor) style.color = currentColor;
      if (currentFormats.includes('l')) style.fontWeight = 'bold';
      if (currentFormats.includes('m')) style.textDecoration = (style.textDecoration || '') + ' line-through';
      if (currentFormats.includes('n')) style.textDecoration = (style.textDecoration || '') + ' underline';
      if (currentFormats.includes('o')) style.fontStyle = 'italic';

      result.push(
        <span key={i} style={style}>
          {content}
        </span>
      );
    }
  }

  return <>{result}</>;
};
