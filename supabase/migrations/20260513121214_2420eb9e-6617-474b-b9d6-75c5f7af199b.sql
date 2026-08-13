CREATE TABLE public.world_edits (
  room_code text NOT NULL,
  x integer NOT NULL,
  y integer NOT NULL,
  z integer NOT NULL,
  block_id integer NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_code, x, y, z)
);

CREATE INDEX idx_world_edits_room ON public.world_edits(room_code);

ALTER TABLE public.world_edits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view world edits"
  ON public.world_edits FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert world edits"
  ON public.world_edits FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update world edits"
  ON public.world_edits FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete world edits"
  ON public.world_edits FOR DELETE
  USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.world_edits;
ALTER TABLE public.world_edits REPLICA IDENTITY FULL;