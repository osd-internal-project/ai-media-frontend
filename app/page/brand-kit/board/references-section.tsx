"use client";

import React, { useRef, useState } from "react";
import { Popconfirm, Spin } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { BoardImage, BoardImageKind } from "./model";
import { AnimatePresence, motion } from "motion/react";
import { spring } from "@/app/lib/motion";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

/** how many style images a generation takes from the kit; mirrors MAX_KIT_REFS on the backend */
export const STYLE_IMAGES_SENT = 2;

type RowProps = {
  label: string;
  hint: string;
  addLabel: string;
  kind: BoardImageKind;
  images: BoardImage[];
  /** marks the images a generation will take */
  sentCount: number;
  onUpload: (file: File, kind: BoardImageKind) => Promise<boolean>;
  onDelete: (id: string) => void;
};

function ImageRow({
  label,
  hint,
  addLabel,
  kind,
  images,
  sentCount,
  onUpload,
  onDelete,
}: RowProps) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const pick = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    await onUpload(file, kind);
    setUploading(false);
  };

  return (
    <div>
      <h3 className="bk-group-label">{label}</h3>
      {/* motion-spec 4.9: the row is a drop zone (marching ants while a file is over it); thumbnails pop in. */}
      <div
        className={`bk-swatches bk-drop${dragOver ? " is-over" : ""}`}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={(e) => {
          // `as`: relatedTarget is the element entered next (always a Node or null for drag events).
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = Array.from(e.dataTransfer.files).find((f) => ACCEPTED.includes(f.type));
          if (file && !uploading) void pick(file);
        }}
      >
        <AnimatePresence initial={false}>
        {images.map((image, index) => (
          <motion.figure
            key={image.id}
            className="bk-thumb"
            layout
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={spring.bouncy}
          >
            {image.url ? (
              // a presigned storage URL: next/image cannot optimize it and would break when it expires
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image.url} alt={image.name} loading="lazy" />
            ) : (
              <span className="bk-thumb-missing">File not found</span>
            )}
            {index < sentCount && (
              <figcaption className="bk-thumb-tag">Sent with images</figcaption>
            )}
            <span className="bk-swatch-actions">
              <Popconfirm
                title={`Delete ${image.name}?`}
                okText="Delete image"
                okButtonProps={{ danger: true }}
                cancelText="Keep image"
                onConfirm={() => onDelete(image.id)}
              >
                <button
                  type="button"
                  className="bk-icon-btn"
                  aria-label={`Delete ${image.name}`}
                >
                  <DeleteOutlined />
                </button>
              </Popconfirm>
            </span>
          </motion.figure>
        ))}
        </AnimatePresence>
        <button
          type="button"
          className="bk-thumb-add"
          disabled={uploading}
          aria-label={addLabel}
          onClick={() => input.current?.click()}
        >
          {uploading ? <Spin size="small" /> : <PlusOutlined />}
        </button>
        <input
          ref={input}
          type="file"
          accept={ACCEPTED.join(",")}
          hidden
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      <p className="bk-note" style={{ marginTop: 8 }}>
        {hint}
      </p>
    </div>
  );
}

type Props = {
  images: BoardImage[];
  onUpload: (file: File, kind: BoardImageKind) => Promise<boolean>;
  onDelete: (id: string) => void;
};

/** Pictures that show the brand: style images steer image generations, logos are kept to attach by hand. */
export default function ReferencesSection({ images, onUpload, onDelete }: Props) {
  return (
    <section aria-labelledby="bk-refs">
      <div className="bk-section-head">
        <h2 className="bk-h2" id="bk-refs">
          References
        </h2>
      </div>
      <div className="bk-groups">
        <ImageRow
          label="Style images"
          addLabel="Add a style image"
          hint={`The first ${STYLE_IMAGES_SENT} go with each image generation as style references, when the form has room. You can drop them per generation.`}
          kind="style_ref"
          images={images.filter((i) => i.kind === "style_ref")}
          sentCount={STYLE_IMAGES_SENT}
          onUpload={onUpload}
          onDelete={onDelete}
        />
        <ImageRow
          label="Logos"
          addLabel="Add a logo"
          hint="Kept with the kit. A logo is sent only when you add it in the generate form, because AI tends to redraw logos."
          kind="logo"
          images={images.filter((i) => i.kind === "logo")}
          sentCount={0}
          onUpload={onUpload}
          onDelete={onDelete}
        />
      </div>
    </section>
  );
}
