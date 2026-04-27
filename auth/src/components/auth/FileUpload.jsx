import { useRef, useState, useCallback } from 'react';
import { Upload, X, CheckCircle, Camera, CreditCard } from 'lucide-react';

/**
 * FileUpload - Drag-and-drop file upload with image preview
 *
 * Props:
 *   label      : string   - e.g. "ID Front", "Selfie"
 *   accept     : string   - e.g. "image/*"
 *   icon       : 'id' | 'selfie'
 *   file       : File | null  - controlled value
 *   onChange   : (file: File | null) => void
 *   error      : string | null
 *   hint       : string   - helper text shown below label
 */
export default function FileUpload({
  label,
  accept = 'image/*',
  icon = 'id',
  file,
  onChange,
  error,
  hint,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState(null);

  const processFile = useCallback((f) => {
    if (!f) return;
    // Validate type
    if (!f.type.startsWith('image/')) {
      onChange(null);
      return;
    }
    // Validate size (max 5MB)
    if (f.size > 5 * 1024 * 1024) {
      onChange(null);
      return;
    }
    onChange(f);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  }, [onChange]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) processFile(dropped);
  }, [processFile]);

  const handleRemove = useCallback(() => {
    onChange(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = '';
  }, [onChange]);

  const IconComponent = icon === 'selfie' ? Camera : CreditCard;

  return (
    <div className="w-full">
      <p className="text-sm font-semibold text-gray-700 mb-1.5">{label}</p>
      {hint && <p className="text-xs text-gray-400 mb-2">{hint}</p>}

      {/* Upload area */}
      {!preview ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`
            relative flex flex-col items-center justify-center gap-3
            w-full h-36 rounded-xl border-2 border-dashed cursor-pointer
            transition-all duration-200 select-none
            ${dragging ? 'border-blue-500 bg-blue-50 scale-[1.01]' : ''}
            ${error ? 'border-red-300 bg-red-50' : !dragging ? 'border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50' : ''}
          `}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          aria-label={`Upload ${label}`}
        >
          <div className={`p-3 rounded-full ${dragging ? 'bg-blue-100' : 'bg-white'} shadow-sm`}>
            <IconComponent
              size={22}
              className={dragging ? 'text-blue-600' : 'text-gray-400'}
            />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">
              {dragging ? 'Drop it here' : 'Tap to upload or drag & drop'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">JPG, PNG or HEIC · Max 5MB</p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => processFile(e.target.files?.[0])}
            aria-hidden="true"
          />
        </div>
      ) : (
        /* Preview state */
        <div className="relative w-full h-36 rounded-xl overflow-hidden border-2 border-green-400 shadow-sm">
          <img
            src={preview}
            alt={`${label} preview`}
            className="w-full h-full object-cover"
          />
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          {/* Verified badge */}
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-green-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow">
            <CheckCircle size={12} />
            Uploaded
          </div>
          {/* Remove button */}
          <button
            type="button"
            onClick={handleRemove}
            className="absolute top-2 right-2 bg-white/90 hover:bg-white text-gray-600 hover:text-red-500 rounded-full p-1 shadow transition-colors"
            aria-label={`Remove ${label}`}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <p className="mt-1.5 text-xs text-red-500">{error}</p>
      )}
    </div>
  );
}