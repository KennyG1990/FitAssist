// TutorialTarget is no longer used — tutorial is now a static overlay.
// Kept as a passthrough wrapper for backwards compatibility during cleanup.
import React from 'react';
import { View, ViewProps } from 'react-native';

interface Props extends ViewProps {
  id: string;
  children: React.ReactNode;
}

export const TutorialTarget: React.FC<Props> = ({ children, style, ...props }) => {
  return <View style={style} {...props}>{children}</View>;
};
