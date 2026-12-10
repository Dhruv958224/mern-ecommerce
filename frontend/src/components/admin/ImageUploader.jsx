import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { imageUrl } from '../../utils/format';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024;

function NewPreview({ file, onRemove }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  return <Thumb src={url} label="New" onRemove={onRemove} />;
}

function Thumb({ src, label, onRemove, main }) {
  return (
    <div className="relative h-24 w-24 overflow-hidden rounded-lg bg-gray-100 ring-1 ring-gray-200">
      {src && <img src={src} alt="" className="h-full w-full object-cover" />}
      {main && (
        <span className="absolute bottom-1 left-1 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
          Main
        </span>
      )}
      {label && !main && (
        <span className="absolute bottom-1 left-1 rounded bg-green-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
          {label}
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove image"
        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black"
      >
        <X size={12} />
      </button>
    </div>
  );
}

// existing: image URLs already saved. newFiles: File objects chosen now.
export default function ImageUploader({
  existing = [],
  newFiles,
  onRemoveExisting,
  onAddFiles,
  onRemoveNew,
  max = 5,
  error,
}) {
  const inputRef = useRef(null);
  const total = existing.length + newFiles.length;

  const handleSelect = (e) => {
    const chosen = Array.from(e.target.files || []);
    e.target.value = ''; // lets the same file be chosen again later

    const accepted = [];
    for (const file of chosen) {
      if (!ALLOWED.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG and WEBP images are allowed`);
      } else if (file.size > MAX_SIZE) {
        toast.error(`${file.name}: each image must be 5MB or smaller`);
      } else if (total + accepted.length >= max) {
        toast.error(`You can add up to ${max} images`);
        break;
      } else {
        accepted.push(file);
      }
    }
    if (accepted.length) onAddFiles(accepted);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {existing.map((url, i) => (
          <Thumb
            key={url}
            src={imageUrl(url)}
            main={i === 0}
            onRemove={() => onRemoveExisting(url)}
          />
        ))}
        {newFiles.map((file, i) => (
          <NewPreview key={`${file.name}-${file.size}-${i}`} file={file} onRemove={() => onRemoveNew(i)} />
        ))}

        {total < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-xs font-medium text-gray-500 transition hover:border-brand-500 hover:text-brand-600"
          >
            <ImagePlus size={22} /> Add
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleSelect}
        className="hidden"
      />
      <p className="mt-2 text-xs text-gray-500">
        {total} of {max} images. JPG, PNG or WEBP, up to 5MB each. The first image is the main one.
      </p>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}