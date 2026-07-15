// eslint-disable-next-line @next/next/no-img-element
export function PhotoPicker({ photos, selected }: { photos: string[]; selected?: string }) {
  return (
    <div className="admin-field">
      <label>Image</label>
      <div className="admin-photo-grid" role="radiogroup" aria-label="Product photo">
        {photos.map((photo) => (
          <label className="admin-photo-option" key={photo} title={photo}>
            <input type="radio" name="image" value={photo} defaultChecked={photo === selected} required />
            {/* Thumbnails only, from the existing public/photos set — plain <img> keeps this server component dependency-free. */}
            <img src={photo} alt="" loading="lazy" />
          </label>
        ))}
      </div>
    </div>
  );
}
