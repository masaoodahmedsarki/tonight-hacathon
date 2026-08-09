import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import { round } from './utils'

let landmarkerPromise = null

const WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task'

export const loadPoseLandmarker = () => {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      try {
        const fileset = await FilesetResolver.forVisionTasks(WASM_URL)
        return await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'IMAGE',
          numPoses: 1,
        })
      } catch (error) {
        landmarkerPromise = null
        throw error
      }
    })()
  }
  return landmarkerPromise
}

// Landmark indices: 0 nose, 11 left shoulder, 12 right shoulder,
// 23 left hip, 24 right hip, 25 left knee, 26 right knee
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

const angleDeg = (a, b, c) => {
  const v1 = { x: a.x - b.x, y: a.y - b.y }
  const v2 = { x: c.x - b.x, y: c.y - b.y }
  const dot = v1.x * v2.x + v1.y * v2.y
  const mag = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y)
  if (mag === 0) return null
  const rad = Math.acos(Math.max(-1, Math.min(1, dot / mag)))
  return (rad * 180) / Math.PI
}

export const analyzeImage = async (imageEl) => {
  if (!imageEl || !imageEl.complete || imageEl.naturalWidth === 0) {
    throw new Error('Image is not loaded')
  }
  const landmarker = await loadPoseLandmarker()
  const results = landmarker.detect(imageEl)
  if (!results || !results.landmarks || results.landmarks.length === 0) {
    return { detected: false, reason: 'No pose detected in this image. Try a full-body photo facing the camera.' }
  }

  const lm = results.landmarks[0]

  const leftShoulder = lm[11]
  const rightShoulder = lm[12]
  const leftHip = lm[23]
  const rightHip = lm[24]
  const leftKnee = lm[25]
  const rightKnee = lm[26]
  const nose = lm[0]

  const shoulderTiltDeg = Math.abs(
    (leftShoulder.y - rightShoulder.y) * 100
  )
  const hipTiltDeg = Math.abs((leftHip.y - rightHip.y) * 100)
  const shoulderWidth = dist(leftShoulder, rightShoulder) * 100
  const hipWidth = dist(leftHip, rightHip) * 100
  const waistIndicator = shoulderWidth > 0 ? hipWidth / shoulderWidth : null
  const torsoLean = nose && leftHip ? Math.abs(nose.x - leftHip.x) * 100 : null
  const kneeAngle = angleDeg(leftHip, leftKnee, { x: leftKnee.x, y: leftKnee.y + 0.5 })
  const postureScore = Math.round(
    Math.max(
      0,
      100 - (shoulderTiltDeg * 6 + hipTiltDeg * 6 + (torsoLean ?? 0) * 3)
    )
  )

  return {
    detected: true,
    landmarksCount: lm.length,
    posture: {
      postureScore: round(Math.min(100, postureScore)),
      shoulderLevel: shoulderTiltDeg < 3 ? 'Level' : shoulderTiltDeg < 7 ? 'Slightly uneven' : 'Noticeably uneven',
      hipLevel: hipTiltDeg < 3 ? 'Level' : hipTiltDeg < 7 ? 'Slightly uneven' : 'Noticeably uneven',
      shoulderWidthPct: round(shoulderWidth),
      hipToShoulderRatio: waistIndicator != null ? round(waistIndicator, 2) : null,
      forwardLeanPct: torsoLean != null ? round(torsoLean) : null,
      kneeAngleDeg: kneeAngle != null ? round(kneeAngle) : null,
    },
    rawLandmarks: lm.map((p) => ({ x: p.x, y: p.y })),
    disclaimer:
      'Pose analysis is an approximate computer-vision estimate and may be inaccurate. It is not a medical assessment.',
  }
}

export const isMediaPipeSupported = () => {
  return typeof document !== 'undefined' && !!document.createElement('canvas').getContext
}
