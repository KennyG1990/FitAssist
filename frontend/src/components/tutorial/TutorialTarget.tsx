import React, { useRef, useEffect } from 'react';
import { View, ViewProps } from 'react-native';
import { useTutorialStore } from '../../store/tutorialStore';

interface Props extends ViewProps {
  id: string;
  children: React.ReactNode;
}

export const TutorialTarget: React.FC<Props> = ({ id, children, style, ...props }) => {
  const ref = useRef<View>(null);
  const { registerTarget, isActive, currentStep } = useTutorialStore();

  const measure = () => {
    ref.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        registerTarget(id, { x, y, width, height });
      }
    });
  };

  // Re-measure whenever step changes (positions shift after scroll)
  useEffect(() => {
    if (!isActive) return;
    const timer = setTimeout(measure, 350);
    return () => clearTimeout(timer);
  }, [currentStep, isActive]);

  // Initial measure
  useEffect(() => {
    const timer = setTimeout(measure, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      ref={ref}
      style={style}
      onLayout={measure}
      collapsable={false}
      {...props}
    >
      {children}
    </View>
  );
};
