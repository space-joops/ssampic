export type PhotoView = {
  id: string;
  url: string;
  width: number;
  height: number;
  /** ISO string (serialisable across the server/client boundary) */
  takenAt: string;
  createdByName: string;
};
