export const getElevation = async (lat: number, lng: number): Promise<number | null> => {
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`,
    )
    const data = await response.json()
    return data.elevation[0]
  } catch (error) {
    console.error('Error obteniendo elevación:', error)
    return null
  }
}
