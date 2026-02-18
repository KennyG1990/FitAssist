import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Platform } from 'react-native';
import { MuscleGroup } from '../data/exerciseDatabase';
import { Ionicons } from '@expo/vector-icons';
import { useProfileStore } from '../store/profileStore';

interface MuscleRecovery {
  muscleGroup: MuscleGroup;
  daysSinceWorked: number;
  status: 'fresh' | 'recovered' | 'moderate' | 'heavy';
  color: string;
}

interface BodyMapProps {
  muscleRecovery: Record<string, MuscleRecovery>;
  selectedMuscleGroups?: MuscleGroup[];
}

export function getRecoveryStatus(daysSinceWorked: number): 'fresh' | 'recovered' | 'moderate' | 'heavy' {
  if (daysSinceWorked < 0) return 'fresh';
  if (daysSinceWorked === 0) return 'heavy';
  if (daysSinceWorked <= 2) return 'moderate';
  return 'recovered';
}

export function getRecoveryAdvice(upperDays: number, coreDays: number, lowerDays: number): string {
  const suggestions: string[] = [];
  if (upperDays >= 0 && upperDays <= 1) suggestions.push('Upper body needs rest');
  if (coreDays >= 0 && coreDays <= 1) suggestions.push('Core needs rest');
  if (lowerDays >= 0 && lowerDays <= 1) suggestions.push('Legs need rest');
  if (suggestions.length === 0) {
    if (upperDays < 0 && coreDays < 0 && lowerDays < 0) return 'All muscle groups ready — pick anything!';
    return 'All recovered — go all out!';
  }
  const ready: string[] = [];
  if (upperDays < 0 || upperDays >= 2) ready.push('upper body');
  if (coreDays < 0 || coreDays >= 2) ready.push('core');
  if (lowerDays < 0 || lowerDays >= 2) ready.push('legs');
  if (ready.length > 0) return `Try ${ready.join(' or ')} today`;
  return 'Consider a rest day or light mobility';
}

// Base image URIs (web)
const FEMALE_FRONT_URI = '/assets/assets/images/body_female_front.png';
const FEMALE_BACK_URI = '/assets/assets/images/body_female_back.png';
const MALE_FRONT_URI = '/assets/assets/images/body_male_front.png';
const MALE_BACK_URI = '/assets/assets/images/body_male_back.png';

// Native requires
const FEMALE_FRONT_REQUIRE = require('../../assets/images/body_female_front.png');
const FEMALE_BACK_REQUIRE = require('../../assets/images/body_female_back.png');
const MALE_FRONT_REQUIRE = require('../../assets/images/body_male_front.png');
const MALE_BACK_REQUIRE = require('../../assets/images/body_male_back.png');

// Base URL for muscle mask PNGs (web only)
const FEMALE_MASKS_BASE = '/assets/assets/images/muscles/';
const MALE_MASKS_BASE = '/assets/assets/images/muscles/male/';

// ── NATIVE STATIC MASK REQUIRES ─────────────────────────────────────────────
// RN bundler requires static require() calls — all mask images must be pre-declared.
// Each mask has a _fill (semi-transparent region) and _outline (crisp border ring).

const FEMALE_MASK_REQUIRES: Record<string, { fill: number; outline: number }> = {
  front_chest:                { fill: require('../../assets/images/muscles/front_chest_fill.png'),                outline: require('../../assets/images/muscles/front_chest_outline.png') },
  front_shoulders:            { fill: require('../../assets/images/muscles/front_shoulders_fill.png'),            outline: require('../../assets/images/muscles/front_shoulders_outline.png') },
  front_biceps:               { fill: require('../../assets/images/muscles/front_biceps_fill.png'),               outline: require('../../assets/images/muscles/front_biceps_outline.png') },
  front_triceps:              { fill: require('../../assets/images/muscles/front_triceps_fill.png'),              outline: require('../../assets/images/muscles/front_triceps_outline.png') },
  front_forearms:             { fill: require('../../assets/images/muscles/front_forearms_fill.png'),             outline: require('../../assets/images/muscles/front_forearms_outline.png') },
  front_abs:                  { fill: require('../../assets/images/muscles/front_abs_fill.png'),                  outline: require('../../assets/images/muscles/front_abs_outline.png') },
  front_obliques:             { fill: require('../../assets/images/muscles/front_obliques_fill.png'),             outline: require('../../assets/images/muscles/front_obliques_outline.png') },
  front_lower_back:           { fill: require('../../assets/images/muscles/front_lower_back_fill.png'),           outline: require('../../assets/images/muscles/front_lower_back_outline.png') },
  front_hip_flexors:          { fill: require('../../assets/images/muscles/front_hip_flexors_fill.png'),          outline: require('../../assets/images/muscles/front_hip_flexors_outline.png') },
  front_glutes:               { fill: require('../../assets/images/muscles/front_glutes_fill.png'),               outline: require('../../assets/images/muscles/front_glutes_outline.png') },
  front_quads:                { fill: require('../../assets/images/muscles/front_quads_fill.png'),                outline: require('../../assets/images/muscles/front_quads_outline.png') },
  front_adductors:            { fill: require('../../assets/images/muscles/front_adductors_fill.png'),            outline: require('../../assets/images/muscles/front_adductors_outline.png') },
  front_hamstrings:           { fill: require('../../assets/images/muscles/front_hamstrings_fill.png'),           outline: require('../../assets/images/muscles/front_hamstrings_outline.png') },
  front_calves:               { fill: require('../../assets/images/muscles/front_calves_fill.png'),               outline: require('../../assets/images/muscles/front_calves_outline.png') },
  front_transverse_abdominis: { fill: require('../../assets/images/muscles/front_transverse_abdominis_fill.png'), outline: require('../../assets/images/muscles/front_transverse_abdominis_outline.png') },
  back_upper_back:            { fill: require('../../assets/images/muscles/back_upper_back_fill.png'),            outline: require('../../assets/images/muscles/back_upper_back_outline.png') },
  back_rear_delts:            { fill: require('../../assets/images/muscles/back_rear_delts_fill.png'),            outline: require('../../assets/images/muscles/back_rear_delts_outline.png') },
  back_shoulders:             { fill: require('../../assets/images/muscles/back_shoulders_fill.png'),             outline: require('../../assets/images/muscles/back_shoulders_outline.png') },
  back_triceps:               { fill: require('../../assets/images/muscles/back_triceps_fill.png'),               outline: require('../../assets/images/muscles/back_triceps_outline.png') },
  back_forearms:              { fill: require('../../assets/images/muscles/back_forearms_fill.png'),              outline: require('../../assets/images/muscles/back_forearms_outline.png') },
  back_lats:                  { fill: require('../../assets/images/muscles/back_lats_fill.png'),                  outline: require('../../assets/images/muscles/back_lats_outline.png') },
  back_lower_back:            { fill: require('../../assets/images/muscles/back_lower_back_fill.png'),            outline: require('../../assets/images/muscles/back_lower_back_outline.png') },
  back_glutes:                { fill: require('../../assets/images/muscles/back_glutes_fill.png'),                outline: require('../../assets/images/muscles/back_glutes_outline.png') },
  back_hamstrings:            { fill: require('../../assets/images/muscles/back_hamstrings_fill.png'),            outline: require('../../assets/images/muscles/back_hamstrings_outline.png') },
  back_calves:                { fill: require('../../assets/images/muscles/back_calves_fill.png'),                outline: require('../../assets/images/muscles/back_calves_outline.png') },
  back_quads:                 { fill: require('../../assets/images/muscles/back_quads_fill.png'),                 outline: require('../../assets/images/muscles/back_quads_outline.png') },
  back_hip_flexors:           { fill: require('../../assets/images/muscles/back_hip_flexors_fill.png'),           outline: require('../../assets/images/muscles/back_hip_flexors_outline.png') },
  back_abs:                   { fill: require('../../assets/images/muscles/back_abs_fill.png'),                   outline: require('../../assets/images/muscles/back_abs_outline.png') },
};

const MALE_MASK_REQUIRES: Record<string, { fill: number; outline: number }> = {
  front_chest:                { fill: require('../../assets/images/muscles/male/front_chest_fill.png'),                outline: require('../../assets/images/muscles/male/front_chest_outline.png') },
  front_shoulders:            { fill: require('../../assets/images/muscles/male/front_shoulders_fill.png'),            outline: require('../../assets/images/muscles/male/front_shoulders_outline.png') },
  front_biceps:               { fill: require('../../assets/images/muscles/male/front_biceps_fill.png'),               outline: require('../../assets/images/muscles/male/front_biceps_outline.png') },
  front_triceps:              { fill: require('../../assets/images/muscles/male/front_triceps_fill.png'),              outline: require('../../assets/images/muscles/male/front_triceps_outline.png') },
  front_forearms:             { fill: require('../../assets/images/muscles/male/front_forearms_fill.png'),             outline: require('../../assets/images/muscles/male/front_forearms_outline.png') },
  front_abs:                  { fill: require('../../assets/images/muscles/male/front_abs_fill.png'),                  outline: require('../../assets/images/muscles/male/front_abs_outline.png') },
  front_obliques:             { fill: require('../../assets/images/muscles/male/front_obliques_fill.png'),             outline: require('../../assets/images/muscles/male/front_obliques_outline.png') },
  front_lower_back:           { fill: require('../../assets/images/muscles/male/front_lower_back_fill.png'),           outline: require('../../assets/images/muscles/male/front_lower_back_outline.png') },
  front_hip_flexors:          { fill: require('../../assets/images/muscles/male/front_hip_flexors_fill.png'),          outline: require('../../assets/images/muscles/male/front_hip_flexors_outline.png') },
  front_glutes:               { fill: require('../../assets/images/muscles/male/front_glutes_fill.png'),               outline: require('../../assets/images/muscles/male/front_glutes_outline.png') },
  front_quads:                { fill: require('../../assets/images/muscles/male/front_quads_fill.png'),                outline: require('../../assets/images/muscles/male/front_quads_outline.png') },
  front_adductors:            { fill: require('../../assets/images/muscles/male/front_adductors_fill.png'),            outline: require('../../assets/images/muscles/male/front_adductors_outline.png') },
  front_hamstrings:           { fill: require('../../assets/images/muscles/male/front_hamstrings_fill.png'),           outline: require('../../assets/images/muscles/male/front_hamstrings_outline.png') },
  front_calves:               { fill: require('../../assets/images/muscles/male/front_calves_fill.png'),               outline: require('../../assets/images/muscles/male/front_calves_outline.png') },
  front_transverse_abdominis: { fill: require('../../assets/images/muscles/male/front_transverse_abdominis_fill.png'), outline: require('../../assets/images/muscles/male/front_transverse_abdominis_outline.png') },
  back_upper_back:            { fill: require('../../assets/images/muscles/male/back_upper_back_fill.png'),            outline: require('../../assets/images/muscles/male/back_upper_back_outline.png') },
  back_rear_delts:            { fill: require('../../assets/images/muscles/male/back_rear_delts_fill.png'),            outline: require('../../assets/images/muscles/male/back_rear_delts_outline.png') },
  back_shoulders:             { fill: require('../../assets/images/muscles/male/back_shoulders_fill.png'),             outline: require('../../assets/images/muscles/male/back_shoulders_outline.png') },
  back_triceps:               { fill: require('../../assets/images/muscles/male/back_triceps_fill.png'),               outline: require('../../assets/images/muscles/male/back_triceps_outline.png') },
  back_forearms:              { fill: require('../../assets/images/muscles/male/back_forearms_fill.png'),              outline: require('../../assets/images/muscles/male/back_forearms_outline.png') },
  back_lats:                  { fill: require('../../assets/images/muscles/male/back_lats_fill.png'),                  outline: require('../../assets/images/muscles/male/back_lats_outline.png') },
  back_lower_back:            { fill: require('../../assets/images/muscles/male/back_lower_back_fill.png'),            outline: require('../../assets/images/muscles/male/back_lower_back_outline.png') },
  back_glutes:                { fill: require('../../assets/images/muscles/male/back_glutes_fill.png'),                outline: require('../../assets/images/muscles/male/back_glutes_outline.png') },
  back_hamstrings:            { fill: require('../../assets/images/muscles/male/back_hamstrings_fill.png'),            outline: require('../../assets/images/muscles/male/back_hamstrings_outline.png') },
  back_calves:                { fill: require('../../assets/images/muscles/male/back_calves_fill.png'),                outline: require('../../assets/images/muscles/male/back_calves_outline.png') },
  back_quads:                 { fill: require('../../assets/images/muscles/male/back_quads_fill.png'),                 outline: require('../../assets/images/muscles/male/back_quads_outline.png') },
  back_hip_flexors:           { fill: require('../../assets/images/muscles/male/back_hip_flexors_fill.png'),           outline: require('../../assets/images/muscles/male/back_hip_flexors_outline.png') },
  back_abs:                   { fill: require('../../assets/images/muscles/male/back_abs_fill.png'),                   outline: require('../../assets/images/muscles/male/back_abs_outline.png') },
};

const MAP_SIZE = 280;

/**
 * Maps each MuscleGroup to the mask PNG files for front and back views.
 * front/back values are the filename stems (without .png).
 */
const MUSCLE_MASKS: Partial<Record<MuscleGroup, { front?: string; back?: string }>> = {
  chest:                { front: 'front_chest' },
  front_delts:          { front: 'front_shoulders' },
  side_delts:           { front: 'front_shoulders' },
  rear_delts:           { back:  'back_rear_delts' },
  shoulders:            { front: 'front_shoulders', back: 'back_shoulders' },
  biceps:               { front: 'front_biceps' },
  triceps:              { front: 'front_triceps', back: 'back_triceps' },
  forearms:             { front: 'front_forearms', back: 'back_forearms' },
  abs:                  { front: 'front_abs' },
  obliques:             { front: 'front_obliques' },
  lower_back:           { front: 'front_lower_back', back: 'back_lower_back' },
  transverse_abdominis: { front: 'front_transverse_abdominis' },
  upper_back:           { back:  'back_upper_back' },
  lats:                 { back:  'back_lats' },
  quads:                { front: 'front_quads', back: 'back_quads' },
  hamstrings:           { front: 'front_hamstrings', back: 'back_hamstrings' },
  glutes:               { front: 'front_glutes',     back: 'back_glutes' },
  calves:               { front: 'front_calves',     back: 'back_calves' },
  hip_flexors:          { front: 'front_hip_flexors', back: 'back_hip_flexors' },
  adductors:            { front: 'front_adductors' },
};

/**
 * Build a deduplicated map of mask file → combined highlight state for the current view.
 */
function buildMaskStates(
  view: 'front' | 'back',
  selectedMuscleGroups: MuscleGroup[],
  muscleRecovery: Record<string, MuscleRecovery>,
): Record<string, { isSelected: boolean; isWorked: boolean }> {
  const states: Record<string, { isSelected: boolean; isWorked: boolean }> = {};

  (Object.entries(MUSCLE_MASKS) as [MuscleGroup, { front?: string; back?: string }][]).forEach(
    ([muscle, masks]) => {
      const maskFile = masks[view];
      if (!maskFile) return;

      const isSelected = selectedMuscleGroups.includes(muscle);
      const recovery = muscleRecovery[muscle];
      const isWorked =
        recovery !== undefined &&
        recovery.daysSinceWorked >= 0 &&
        recovery.daysSinceWorked <= 2;

      if (!isSelected && !isWorked) return;

      if (!states[maskFile]) states[maskFile] = { isSelected: false, isWorked: false };
      if (isSelected) states[maskFile].isSelected = true;
      if (isWorked) states[maskFile].isWorked = true;
    },
  );

  return states;
}

export default function BodyMap({ muscleRecovery, selectedMuscleGroups = [] }: BodyMapProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const { profile } = useProfileStore();
  const isFront = view === 'front';

  // Determine which character to show — male if gender is 'male', female otherwise
  const isMale = profile.gender === 'male';

  // Memoize maskStates so it only recalculates when props actually change
  const maskStates = useMemo(
    () => buildMaskStates(view, selectedMuscleGroups, muscleRecovery),
    [view, selectedMuscleGroups, muscleRecovery],
  );

  // Full web map: native HTML div containing image + overlay divs
  // Must use HTML elements (not RN View) so CSS mask-image divs render correctly
  const renderWebMap = () => {
    const uri = isMale
      ? (isFront ? MALE_FRONT_URI : MALE_BACK_URI)
      : (isFront ? FEMALE_FRONT_URI : FEMALE_BACK_URI);
    const masksBase = isMale ? MALE_MASKS_BASE : FEMALE_MASKS_BASE;
    const maskStates = buildMaskStates(view, selectedMuscleGroups, muscleRecovery);

    return (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      <div style={{ position: 'relative', width: MAP_SIZE, height: MAP_SIZE } as any}>
        {/* Base character image */}
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <img
          src={uri}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: MAP_SIZE,
            height: MAP_SIZE,
            objectFit: 'contain',
            zIndex: 1,
          } as React.CSSProperties}
          alt="Body map"
        />

        {/* Pixel-perfect muscle highlight overlays — two layers per muscle (fill + crisp outline) */}
        {Object.entries(maskStates).map(([maskFile, { isSelected, isWorked }]) => {
          // Selected = blue; worked = red-orange
          const fillColor  = isSelected ? 'rgba(30,130,255,0.42)'   : 'rgba(210,35,35,0.40)';
          const lineColor  = isSelected ? 'rgba(80,200,255,1)'      : 'rgba(255,120,50,1)';

          const fillUrl    = `${masksBase}${maskFile}_fill.png`;
          const outlineUrl = `${masksBase}${maskFile}_outline.png`;

          const maskBase: React.CSSProperties = {
            position: 'absolute',
            top: 0, left: 0,
            width: MAP_SIZE,
            height: MAP_SIZE,
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center center',
            maskPosition: 'center center',
            pointerEvents: 'none',
            zIndex: 2,
            transition: 'opacity 0.2s ease',
          };

          return [
            /* light fill layer */
            <div
              key={`${maskFile}-fill`}
              style={{
                ...maskBase,
                backgroundColor: fillColor,
                WebkitMaskImage: `url(${fillUrl})`,
                maskImage: `url(${fillUrl})`,
              } as React.CSSProperties}
            />,
            /* solid outline layer — crisp, tight, NO spreading blur */
            <div
              key={`${maskFile}-outline`}
              style={{
                ...maskBase,
                backgroundColor: lineColor,
                WebkitMaskImage: `url(${outlineUrl})`,
                maskImage: `url(${outlineUrl})`,
              } as React.CSSProperties}
            />,
          ];
        })}
      </div>
    );
  };

  // Native map — uses tintColor on pre-required mask PNGs for pixel-perfect highlights
  // tintColor colorises the WHITE pixels in each mask to the desired highlight color
  const renderNativeMap = () => {
    const baseSource = isMale
      ? (isFront ? MALE_FRONT_REQUIRE : MALE_BACK_REQUIRE)
      : (isFront ? FEMALE_FRONT_REQUIRE : FEMALE_BACK_REQUIRE);

    const maskRequires = isMale ? MALE_MASK_REQUIRES : FEMALE_MASK_REQUIRES;
    const maskStates = buildMaskStates(view, selectedMuscleGroups, muscleRecovery);

    return (
      <View style={{ width: MAP_SIZE, height: MAP_SIZE }}>
        {/* Base character */}
        <Image
          source={baseSource}
          style={{ position: 'absolute', width: MAP_SIZE, height: MAP_SIZE }}
          resizeMode="contain"
        />
        {/* Muscle highlight overlays via tintColor on mask PNGs */}
        {Object.entries(maskStates).map(([maskFile, { isSelected, isWorked }]) => {
          const masks = maskRequires[maskFile];
          if (!masks) return null;

          const fillColor   = isSelected ? 'rgba(30,130,255,0.45)'  : 'rgba(210,35,35,0.42)';
          const outlineColor = isSelected ? 'rgb(80,200,255)'        : 'rgb(255,120,50)';

          return [
            /* semi-transparent fill layer */
            <Image
              key={`${maskFile}-fill`}
              source={masks.fill}
              style={{
                position: 'absolute',
                width: MAP_SIZE,
                height: MAP_SIZE,
                tintColor: fillColor,
              }}
              resizeMode="contain"
            />,
            /* crisp outline ring layer */
            <Image
              key={`${maskFile}-outline`}
              source={masks.outline}
              style={{
                position: 'absolute',
                width: MAP_SIZE,
                height: MAP_SIZE,
                tintColor: outlineColor,
              }}
              resizeMode="contain"
            />,
          ];
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.mapWrapper}>
        {Platform.OS === 'web' ? renderWebMap() : renderNativeMap()}
      </View>

      <TouchableOpacity
        style={styles.toggleButton}
        onPress={() => setView(v => (v === 'front' ? 'back' : 'front'))}
        activeOpacity={0.7}
      >
        <Ionicons name="repeat" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
        <Text style={styles.toggleText}>
          {isFront ? 'VIEW BACK' : 'VIEW FRONT'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  mapWrapper: {
    width: MAP_SIZE,
    height: MAP_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#555',
    marginTop: 12,
  },
  toggleText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
