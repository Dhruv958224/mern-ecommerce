import { useState } from 'react';
import { imageUrl } from '../../utils/format';

export default function ImageGallery({ images = [], name }) {
  const [active, setActive] = useState(0);
  const list = images.length ? images : [''];

  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {list.length > 1 && (
        <div className="flex gap-2 sm:flex-col">
          {list.map((img, i) => (
            <button
              key={img + i}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100 ring-2 transition sm:h-20 sm:w-20 ${
                i === active ? 'ring-brand-600' : 'ring-transparent hover:ring-gray-300'
              }`}
            >
              <img src={imageUrl(img)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="aspect-square flex-1 overflow-hidden rounded-2xl bg-gray-100 ring-1 ring-gray-200">
        <img
          src={imageUrl(list[active])}
          alt={name}
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
}