import { PrismaClient, PlanType, GoalType } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // 1) Create a user
  const user = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      name: 'New Mom',
      passwordHash: 'placeholder', // replace when you add real auth
      age: 28,
      weight: 150,
      postpartum: true,
      breastfeeding: true,
      goalWeight: 135,
      goalType: GoalType.weight_loss
    }
  })

  // 2) Create a weekly plan (workout + meals in one Plan, per our schema)
  const start = new Date()
  const end = new Date(start)
  end.setDate(start.getDate() + 6)

  const plan = await prisma.plan.create({
    data: {
      userId: user.id,
      type: PlanType.workout,
      startDate: start,
      endDate: end
    }
  })

  // 3) Simple 7-day seed
  const workouts = [
    'Core + Glutes (Pelvic tilts, Glute bridges, Bird-dogs)',
    'Low-impact Cardio Walk 25 min',
    'Upper Body (Light DB rows, Press, Biceps)',
    'Active Rest / Mobility 20 min',
    'Lower Body (Bodyweight squats, Step-ups, Calf raises)',
    'Walk + Core 25 min',
    'Stretch + Breathwork 20 min'
  ]

  const meals = [
    { title: 'Chicken & Veggie Bowl', ingredients: 'chicken breast,rice,broccoli,avocado,salsa', macros: { protein: 40, carbs: 45, fat: 12 } },
    { title: 'Greek Yogurt Parfait', ingredients: 'greek yogurt,berries,honey,granola', macros: { protein: 28, carbs: 35, fat: 7 } },
    { title: 'Beef Taco Salad', ingredients: 'lean ground beef,lettuce,tomatoes,cheese,beans,salsa', macros: { protein: 38, carbs: 30, fat: 15 } },
    { title: 'Egg Scramble + Toast', ingredients: 'eggs,spinach,toast,olive oil', macros: { protein: 24, carbs: 22, fat: 14 } },
    { title: 'Turkey Wrap', ingredients: 'turkey,tortilla,lettuce,cheese,mustard', macros: { protein: 32, carbs: 28, fat: 9 } },
    { title: 'Cottage Cheese Bowl', ingredients: 'cottage cheese,pineapple,chia', macros: { protein: 26, carbs: 24, fat: 6 } },
    { title: 'Salmon + Rice + Greens', ingredients: 'salmon,rice,spinach,lemon', macros: { protein: 35, carbs: 40, fat: 14 } }
  ]

  // Create 7 days of workouts
  await Promise.all(
    workouts.map((details, i) =>
      prisma.workout.create({
        data: {
          planId: plan.id,
          day: i + 1,
          title: `Day ${i + 1}`,
          details,
          duration: 20 + (i % 3) * 5
        }
      })
    )
  )

  // Create 7 days of meals (1 per day for demo)
  await Promise.all(
    meals.map((m, i) =>
      prisma.meal.create({
        data: {
          planId: plan.id,
          day: i + 1,
          title: m.title,
          ingredients: m.ingredients,
          macros: m.macros // MySQL JSON column: you can pass an object
        }
      })
    )
  )

  console.log('✅ Seed complete: user + 7-day plan with workouts & meals')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
