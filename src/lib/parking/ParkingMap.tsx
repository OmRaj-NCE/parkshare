'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import styles from './ParkingMap.module.css'

type MapSpace = {
  id: string
  title: string
  locality: string
  latitude: number | null
  longitude: number | null
  price_per_hour: number
}

interface Props {
  spaces: MapSpace[]
  selectedId?: string | null
  onSelect?: (id: string) => void
}

const PATNA_CENTER: [number, number] = [25.5941, 85.1376]

export default function ParkingMap({ spaces, onSelect }: Props) {
  const mapRef = useRef<L.Map | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const markersRef = useRef<L.Marker[]>([])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current).setView(PATNA_CENTER, 12)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    // Clear existing markers
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    const valid = spaces.filter(
      (s) => typeof s.latitude === 'number' && typeof s.longitude === 'number'
    )

    const bounds = L.latLngBounds([])

        valid.forEach((space) => {
      const marker = L.circleMarker([space.latitude!, space.longitude!], {
        radius: 10,
        color: '#154bb0',
        fillColor: '#2f7bf6',
        fillOpacity: 0.9,
        weight: 2,
      })
        .addTo(map)
        .bindPopup(
          `<strong>${escapeHtml(space.title)}</strong><br/>${escapeHtml(space.locality)}<br/>₹${space.price_per_hour}/hr`
        )

      marker.on('click', () => {
        onSelect?.(space.id)
      })

      markersRef.current.push(marker as unknown as L.Marker)
      bounds.extend([space.latitude!, space.longitude!])
    })

    if (valid.length > 0) {
      map.fitBounds(bounds.pad(0.2), { maxZoom: 14 })
    }
  }, [spaces, onSelect])

  return <div ref={containerRef} className={styles.map} />
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}