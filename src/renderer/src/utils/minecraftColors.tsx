import React from 'react';
import { fromFormattedString, render, TextComponent, RenderNode } from '@xmcl/text-component';

export const renderMinecraftText = (text: string | TextComponent) => {
  if (!text) return null;

  let component: TextComponent;
  if (typeof text === 'string') {
    // If it looks like JSON, try to parse it
    if (text.startsWith('{') || text.startsWith('[')) {
      try {
        component = JSON.parse(text);
      } catch (e) {
        component = fromFormattedString(text);
      }
    } else {
      component = fromFormattedString(text);
    }
  } else {
    component = text;
  }

  const renderNode = (node: RenderNode, index: number): React.ReactNode => {
    const { style, component: comp, children } = node;
    
    // Convert style object to React.CSSProperties
    // The library returns CSS property names as keys
    const reactStyle: React.CSSProperties = { ...style as any };

    return (
      <span key={index} style={reactStyle}>
        {(comp as any).text || ''}
        {children && children.map((child, i) => renderNode(child, i))}
      </span>
    );
  };

  try {
    const rootNode = render(component);
    return renderNode(rootNode, 0);
  } catch (e) {
    return <span>{typeof text === 'string' ? text : JSON.stringify(text)}</span>;
  }
};
