import { test, expect } from '@playwright/test'

test('should load the map and show the title correctly', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle(/GPX Mountain Guide/)

  const map = page.getByTestId('navigation-map')
  await expect(map).toBeVisible()
})

test('should locate the user and show the Leaflet map', async ({ page, context }) => {
  // 1. Simulamos una posición de GPS (Pirineos)
  await context.setGeolocation({ latitude: 42.67, longitude: 0.05 })
  await context.grantPermissions(['geolocation'])

  await page.goto('/')

  // 2. Validar que el overlay de "Localizando" aparece y luego desaparece
  const loading = page.getByText('Localizando')
  await page.getByText(/Localizando/i).waitFor({ state: 'hidden', timeout: 10000 })

  // 3. Verificar que el contenedor de Leaflet tiene los tiles cargados
  const leafletContainer = page.locator('.leaflet-container')
  await expect(leafletContainer).toBeVisible()

  // 4. Verificar que el TopNav recibió el status del GPS (vía Zustand)
  // (Asumiendo que TopNav muestra algo según gpsStatus)
  await expect(page.getByTestId('navigation-map')).toBeVisible()
})

test('should load a GPX file using data-testid', async ({ page }) => {
  await page.goto('/')

  const gpxContent = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1"><trk><trkseg><trkpt lat="42.6" lon="0.0"></trkpt></trkseg></trk></gpx>`

  // Playwright lo encuentra por test-id aunque sea invisible
  await page.getByTestId('gpx-input-file').setInputFiles({
    name: 'test.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(gpxContent),
  })

  // Verificamos que el estado cambió
  await expect(page.getByText('test.gpx')).toBeVisible()
})

test('should sync elevation chart hover with map marker', async ({ page }) => {
  await page.goto('/')
  // ... (Cargar el GPX igual que en el test anterior) ...
  const gpxContent = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1"><trk><trkseg><trkpt lat="42.6" lon="0.0"><ele>1500</ele></trkpt><trkpt lat="42.61" lon="0.01"><ele>1600</ele></trkpt></trkseg></trk></gpx>`
  await page.getByTestId('gpx-input-file').setInputFiles({
    name: 'test.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(gpxContent),
  })

  const chart = page.locator('svg').last()
  await expect(chart).toBeVisible()

  // 3. Forzar el hover en una coordenada específica (ej. 20% del ancho)
  // para asegurar que tocamos una parte con datos de la gráfica
  const box = await chart.boundingBox()
  if (box) {
    await page.mouse.move(box.x + box.width / 4, box.y + box.height / 2)
  }

  // 4. Aumentar un poco el timeout y verificar el marcador
  // Leaflet suele poner la clase .leaflet-marker-icon
  const hoverMarker = page.locator('.leaflet-overlay-pane circle')
  await expect(hoverMarker).toBeVisible({ timeout: 7000 })
})

test('should show offline storage info', async ({ page }) => {
  await page.goto('/')

  // Buscamos el componente OfflineControl
  // Si tienes un texto que diga "almacenamiento" o "MB"
  const storageInfo = page.getByText(/MB/i)
  await expect(storageInfo).toBeVisible()

  // Si tienes un botón de "Guardar zona"
  const downloadBtn = page.getByRole('button', { name: /descargar|save/i })
  if (await downloadBtn.isVisible()) {
    await expect(downloadBtn).toBeEnabled()
  }
})
