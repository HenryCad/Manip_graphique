import { useState } from 'react';
import type { DragEvent } from 'react';
import { Icon } from './Icon';

interface FileUploadProps {
  busy: boolean;
  onBrowse: () => void;
  onFile: (file: File) => void;
}

export function FileUpload({ busy, onBrowse, onFile }: FileUploadProps) {
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];

    if (file) {
      onFile(file);
    }
  }

  return (
    <div
      className={`file-upload${dragging ? ' is-dragging' : ''}`}
      onDragEnter={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
      aria-busy={busy}
    >
      <div className="upload-icon">
        <Icon name="upload" size={28} />
      </div>
      <h2>{dragging ? 'Déposez l’image' : 'Déposez votre image ici'}</h2>
      <p>ou sélectionnez un fichier depuis votre appareil</p>
      <button className="button button-primary" type="button" onClick={onBrowse} disabled={busy}>
        {busy ? 'Ouverture…' : 'Choisir une image'}
      </button>
      <span className="upload-formats">JPG, JPEG ou PNG · 20 Mo maximum</span>
    </div>
  );
}
