"use client";

import { useState } from "react";

export default function CleanDataPage() {
  const [loading, setLoading] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setDownloadUrl(null);

    const formData = new FormData(e.currentTarget);

    const res = await fetch("/api/clean-data", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      alert("Error cleaning data");
      setLoading(false);
      return;
    }

    // Blob response → CSV download
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    setDownloadUrl(url);
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6">
      <h1 className="text-2xl text-white font-bold mb-4">
        Data Cleaning & Deduplication Tool
      </h1>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 w-full max-w-md bg-gray-100 p-4 rounded-lg"
      >
        <label className="flex text-black flex-col">
          File 1 (CSV):
          <input
            className="bg-gray-500 text-white p-1 rounded-md"
            type="file"
            name="file1"
            accept=".csv"
            required
          />
        </label>
        <label className="flex text-black flex-col">
          File 2 (XLSX):
          <input
            className="bg-gray-500 text-white p-1 rounded-md"
            type="file"
            name="file2"
            accept=".xlsx"
            required
          />
        </label>
        <label className="flex  text-black flex-col">
          File 3 (TXT):
          <input
            className="bg-gray-500 text-white p-1 rounded-md"
            type="file"
            name="file3"
            accept=".txt"
            required
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600  text-white py-2 rounded-md mt-3"
        >
          {loading ? "Processing..." : "Clean & Download"}
        </button>
      </form>

      {downloadUrl && (
        <div className="flex flex-col items-center gap-3 mt-6">
          <a
            href={downloadUrl}
            download="final_cleaned.csv"
            className="bg-green-600 text-white py-2 px-4 rounded-md"
          >
            Download Master CSV
          </a>

          {["France", "Germany", "Italy", "Spain", "UK"].map((country) => (
            <button
              key={country}
              className="bg-purple-600 text-white py-2 px-4 rounded-md"
              onClick={async () => {
                const formData = new FormData();
                formData.append(
                  "file1",
                  (
                    document.querySelector(
                      "input[name='file1']"
                    ) as HTMLInputElement
                  ).files![0]
                );
                formData.append(
                  "file2",
                  (
                    document.querySelector(
                      "input[name='file2']"
                    ) as HTMLInputElement
                  ).files![0]
                );
                formData.append(
                  "file3",
                  (
                    document.querySelector(
                      "input[name='file3']"
                    ) as HTMLInputElement
                  ).files![0]
                );
                formData.append("country", country);

                const res = await fetch("/api/clean-data", {
                  method: "POST",
                  body: formData,
                });
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `${country.toLowerCase()}.csv`;
                link.click();
              }}
            >
              Download {country} CSV
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
