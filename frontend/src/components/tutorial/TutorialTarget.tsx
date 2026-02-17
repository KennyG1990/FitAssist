import React, { useRef, useEffect } from 'react';
import { View, ViewProps } from 'react-native';
import { useTutorialStore } from '../../store/tutorialStore';

interface Props extends ViewProps {
  id: string;
  children: React.ReactNode;
}

export const TutorialTarget: React.FC<Props> = ({ id, children, style, ...props }) => {
  const ref = useRef<View>(null);
  const { registerTarget } = useTutorialStore();

  const measure = () => {
    ref.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        registerTarget(id, { x, y, width, height });
      }
    });
  };

  useEffect(() => {
    // Measure after a small delay to ensure layout is complete
    const timer = setTimeout(() => {
      ref.current?.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          registerTarget(id, { x, y, width, height });
        }
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [id, registerTarget]);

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
