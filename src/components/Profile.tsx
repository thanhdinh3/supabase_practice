import { useEffect, useState } from 'react'
import { useProfile } from '../hooks/useProfile'

export function Profile({ userId }: { userId: string }) {
  const { profile, loading, error, updateProfile } = useProfile(userId)
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Sync form fields once the profile loads.
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '')
      setBio(profile.bio ?? '')
    }
  }, [profile])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    const ok = await updateProfile({ full_name: fullName.trim(), bio: bio.trim() })
    setSaving(false)
    if (ok) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  if (loading) return <p>Loading profile…</p>
  if (!profile) return <p className="message error">{error ?? 'No profile found.'}</p>

  return (
    <div className="profile-card">
      <h2>My profile</h2>

      <form onSubmit={handleSubmit}>
        <label>
          Email (read-only)
          <input value={profile.email ?? ''} disabled />
        </label>

        <label>
          Full name
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your name"
          />
        </label>

        <label>
          Bio
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="A short bio"
            rows={3}
          />
        </label>

        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        {saved && <span className="message">Saved ✓</span>}
        {error && <span className="message error">{error}</span>}
      </form>

      <p className="muted">
        Joined {new Date(profile.created_at).toLocaleDateString()}
      </p>
    </div>
  )
}
