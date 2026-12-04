
'use client';

import { useState } from 'react';

const BLUE = '#0050FF';

type Clip = {
  file: File | null;
  url: string | null;
  title: string;
  artist: string;
};

const createEmptyClips = (): Clip[] =>
  Array.from({ length: 10 }, () => ({
    file: null,
    url: null,
    title: '',
    artist: '',
  }));

export default function Hot100Reveal() {
  const [clips, setClips] = useState<Clip[]>(createEmptyClips);

  function updateText(
    index: number,
    field: 'title' | 'artist',
    value: string
  ) {
    setClips((previous) =>
      previous.map((clip, i) =>
        i === index ? { ...clip, [field]: value } : clip
      )
    );
  }

  function uploadVideo(index: number, file: File | undefined) {
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      alert('Please select a video file.');
      return;
    }

    const url = URL.createObjectURL(file);

    setClips((previous) => {
      const updated = [...previous];

      if (updated[index].url) {
        URL.revokeObjectURL(updated[index].url!);
      }

      updated[index] = {
        ...updated[index],
        file,
        url,
      };

      return updated;
    });
  }

  function removeVideo(index: number) {
    setClips((previous) => {
      const updated = [...previous];

      if (updated[index].url) {
        URL.revokeObjectURL(updated[index].url!);
      }

      updated[index] = {
        ...updated[index],
        file: null,
        url: null,
      };

      return updated;
    });
  }

  const uploadedCount = clips.filter((clip) => clip.file).length;

  return (
    <main className="min-h-screen bg-black text-white px-5 py-10 md:px-10">
      <div className="max-w-5xl mx-auto">

        <header className="mb-10">
          <p
            className="text-sm font-bold tracking-widest mb-3"
            style={{ color: BLUE }}
          >
            ELIO CHARTS
          </p>

          <h1 className="text-4xl md:text-5xl font-black">
            VIDEO EDITOR
          </h1>

          <p className="text-gray-400 mt-3">
            Upload your weekly Top 10 countdown clips.
          </p>
        </header>

        <section className="border border-white/15 p-5 mb-8">
          <div className="flex justify-between items-center gap-4 mb-3">
            <h2 className="font-bold">YOUR COUNTDOWN</h2>
            <span className="text-sm text-gray-400">
              {uploadedCount}/10 VIDEOS UPLOADED
            </span>
          </div>

          <div className="w-full h-2 bg-white/10">
            <div
              className="h-full transition-all"
              style={{
                width: `${uploadedCount * 10}%`,
                backgroundColor: BLUE,
              }}
            />
          </div>

          <p className="text-sm text-gray-400 mt-3">
            Each song will have a 10-second segment.
            Total countdown: 1 minute 40 seconds.
          </p>
        </section>

        <div className="space-y-5">
          {clips.map((clip, index) => {
            const rank = 10 - index;

            return (
              <section
                key={rank}
                className="border border-white/15 p-5"
              >
                <div className="flex items-center gap-4 mb-5">
                  <div
                    className="w-14 h-14 flex items-center justify-center text-2xl font-black"
                    style={{
                      backgroundColor: BLUE,
                      color: 'white',
                    }}
                  >
                    {rank}
                  </div>

                  <div>
                    <h2 className="font-bold text-lg">
                      NUMBER {rank}
                    </h2>
                    <p className="text-sm text-gray-400">
                      10-second video segment
                    </p>
                  </div>
                </div>

                {clip.url ? (
                  <div className="mb-5">
                    <video
                      src={clip.url}
                      controls
                      playsInline
                      className="w-full max-h-80 bg-black object-contain"
                    />

                    <div className="flex justify-between items-center mt-3 gap-3">
                      <p className="text-sm text-gray-400 truncate">
                        {clip.file?.name}
                      </p>

                      <button
                        onClick={() => removeVideo(index)}
                        className="text-sm text-red-400 shrink-0"
                      >
                        REMOVE VIDEO
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    className="flex flex-col items-center justify-center border border-dashed border-white/30 p-8 cursor-pointer hover:border-white/70 transition mb-5"
                  >
                    <span className="text-3xl mb-3">+</span>
                    <span className="font-bold text-sm">
                      UPLOAD VIDEO
                    </span>
                    <span className="text-xs text-gray-500 mt-2">
                      Select the clip for number {rank}
                    </span>

                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(event) =>
                        uploadVideo(
                          index,
                          event.target.files?.[0]
                        )
                      }
                    />
                  </label>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-400 mb-2">
                      SONG TITLE
                    </label>
                    <input
                      type="text"
                      value={clip.title}
                      onChange={(event) =>
                        updateText(index, 'title', event.target.value)
                      }
                      placeholder="Enter song title"
                      className="w-full bg-white/5 border border-white/20 p-3 text-white outline-none focus:border-white/60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-400 mb-2">
                      ARTIST
                    </label>
                    <input
                      type="text"
                      value={clip.artist}
                      onChange={(event) =>
                        updateText(index, 'artist', event.target.value)
                      }
                      placeholder="Enter artist name"
                      className="w-full bg-white/5 border border-white/20 p-3 text-white outline-none focus:border-white/60"
                    />
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <footer className="mt-10 border-t border-white/15 pt-6">
          <p className="text-sm text-gray-400">
            {uploadedCount === 10
              ? 'All 10 video clips are uploaded.'
              : `${10 - uploadedCount} more video clips to upload.`}
          </p>
        </footer>

      </div>
    </main>
  );
}
