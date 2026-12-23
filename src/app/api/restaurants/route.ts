import { prisma } from "@/db/prisma-client"
import { NextRequest, NextResponse } from "next/server"
import ApiEvent from "../shared/api-event"

export async function GET(request: NextRequest) {
  const f = "listRestaurants"
  const apiEvent = new ApiEvent(request)
  apiEvent.logPrettyString()
  try {
    console.log({ f }, "Fetching restaurants")
    const restaurants = await prisma.restaurants.findMany({
      include: {
        votes: true,
      },
    })

    if (restaurants.length === 0) {
      console.log({ f }, "No restaurants found")
      const response = NextResponse.json(
        { error: "No restaurants found" },
        { status: 200 },
      )
      return response
    }

    console.log({ f }, `Fetched ${restaurants.length} restaurants`)
    console.log({ f }, "Sample restaurant", restaurants[0])

    const waitlistsByRestaurantIsoDate = await prisma.gdcwaitlist.groupBy({
      by: ["restaurantid", "isodate"],
    })

    const restaurantsWithWaitlists = restaurants.map((restaurant) => {
      const waitlists = waitlistsByRestaurantIsoDate.filter(
        (waitlist) => waitlist.restaurantid === restaurant.id,
      )

      return {
        ...restaurant,
        waitlists,
      }
    })

    const response = NextResponse.json(restaurantsWithWaitlists, {
      status: 200,
    })

    console.log({ f }, "✅ Success", response)
    return response
  } catch (error) {
    console.error({ f }, "❌", error)
    const response = NextResponse.json(
      {
        error: {
          message: "Generic error",
          code: "GenericError",
        },
      },
      { status: 500 },
    )
    console.log({ f }, "❌", response)
    return response
  }
}
