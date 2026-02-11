import re

file_path = '/app/frontend/app/profile.tsx'

with open(file_path, 'r') as f:
    content = f.read()

# 1. Add "Build Strength" to FITNESS_GOALS
# Search for: { value: 'build_muscle', label: 'Build Muscle', icon: 'barbell' as const },
old_goal_option = "{ value: 'build_muscle', label: 'Build Muscle', icon: 'barbell' as const },"
new_goal_option = "{ value: 'build_muscle', label: 'Build Muscle', icon: 'barbell' as const },\n  { value: 'build_strength', label: 'Build Strength', icon: 'hammer' as const },"
content = content.replace(old_goal_option, new_goal_option)

# 2. Add "Daily Nutritional Targets" section
# I'll insert this after the BMI section and before Fitness Goal section.
# Search for: {bmi && ( ... </View> )} </View>
# This pattern is hard to match reliably with regex due to nested views.
# I'll look for the end of the BMI section:
# <Text style={styles.bmiNote}> ... </Text>
# </View>
# )}
# </View>

# Let's find the closing tag of the BMI Card section.
# It ends with:
#                 <Text style={styles.bmiNote}>
#                   {bmiCategory === 'Normal'
#                     ? 'Great job! Your BMI is in the healthy range.'
#                     : bmiCategory === 'Underweight'
#                     ? 'Consider increasing calorie intake with nutrient-rich foods.'
#                     : 'Regular exercise and balanced nutrition can help reach optimal BMI.'}
#                 </Text>
#               </View>
#             )}
#           </View>

# I'll search for the `Fitness Goal` section start:
# {/* Fitness Goal */}
# <View style={styles.section}>

# And insert my new Nutrition Section BEFORE it.

nutrition_section = """
          {/* Daily Nutritional Targets */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="nutrition-outline" size={18} color="#4ECDC4" /> Daily Targets
            </Text>
            
            {/* We need to calculate these here or import a helper */}
            {(() => {
               // Temporary calculation logic for display (mirroring store)
               // In a real app, this should be a selector or memoized value from store
               const w = profile.weight || 70; // Fallback weight
               
               // BMR Estimate (Mifflin-St Jeor) - Simplified
               const bmr = 10 * w + 6.25 * (profile.height || 170) - 5 * (profile.age || 30) + (profile.gender === 'female' ? -161 : 5);
               
               // TDEE Estimate (Sedentary/Light Activity baseline)
               const tdee = bmr * 1.35;
               
               // Goal Adjustment
               const adjustment = profile.fitnessGoal === 'lose_weight' ? -500 :
                                  profile.fitnessGoal === 'build_muscle' ? 300 :
                                  profile.fitnessGoal === 'build_strength' ? 250 :
                                  profile.fitnessGoal === 'improve_endurance' ? 200 : 0;
                                  
               const dailyCals = Math.round(tdee + adjustment);
               
               // Macro Split (approximate)
               // Strength/Muscle: High Protein (30%), Mod Fat (25%), Rest Carb
               // Endurance: High Carb (50%), Mod Protein (20%), Rest Fat
               const isStrength = profile.fitnessGoal === 'build_muscle' || profile.fitnessGoal === 'build_strength';
               const proteinRatio = isStrength ? 0.3 : 0.25;
               const fatRatio = 0.25;
               const carbRatio = 1 - proteinRatio - fatRatio;
               
               const protein = Math.round((dailyCals * proteinRatio) / 4);
               const fats = Math.round((dailyCals * fatRatio) / 9);
               const carbs = Math.round((dailyCals * carbRatio) / 4);
               
               return (
                 <View style={styles.nutritionCard}>
                   <View style={styles.nutritionRow}>
                     <View style={styles.nutritionItem}>
                       <Text style={styles.nutritionValue}>{dailyCals}</Text>
                       <Text style={styles.nutritionLabel}>Calories</Text>
                     </View>
                     <View style={styles.verticalDivider} />
                     <View style={styles.nutritionItem}>
                       <Text style={styles.nutritionValue}>{protein}g</Text>
                       <Text style={styles.nutritionLabel}>Protein</Text>
                     </View>
                     <View style={styles.verticalDivider} />
                     <View style={styles.nutritionItem}>
                       <Text style={styles.nutritionValue}>{carbs}g</Text>
                       <Text style={styles.nutritionLabel}>Carbs</Text>
                     </View>
                     <View style={styles.verticalDivider} />
                     <View style={styles.nutritionItem}>
                       <Text style={styles.nutritionValue}>{fats}g</Text>
                       <Text style={styles.nutritionLabel}>Fats</Text>
                     </View>
                   </View>
                   <Text style={styles.nutritionNote}>
                     *Estimated daily targets based on your goal: {profile.fitnessGoal ? profile.fitnessGoal.replace('_', ' ').toUpperCase() : 'MAINTAIN'}
                   </Text>
                 </View>
               );
            })()}
          </View>
"""

insert_marker = "{/* Fitness Goal */}"
if insert_marker in content:
    content = content.replace(insert_marker, nutrition_section + "\n\n          " + insert_marker)
else:
    print("WARNING: Could not find Fitness Goal section to insert before.")

# 3. Add styles
# I need to add styles for `nutritionCard`, `nutritionRow`, `nutritionItem`, `nutritionValue`, `nutritionLabel`, `verticalDivider`, `nutritionNote`
styles_marker = "const styles = StyleSheet.create({"
new_styles = """
  nutritionCard: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  nutritionItem: {
    alignItems: 'center',
    flex: 1,
  },
  nutritionValue: {
    color: '#4ECDC4',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  nutritionLabel: {
    color: '#95A5A6',
    fontSize: 12,
  },
  verticalDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#333',
  },
  nutritionNote: {
    color: '#666',
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 4,
  },
"""

# Insert styles at the beginning of the styles object
if styles_marker in content:
    content = content.replace(styles_marker, styles_marker + new_styles)

with open(file_path, 'w') as f:
    f.write(content)

print("Updated profile.tsx with Build Strength option and Nutrition display.")
