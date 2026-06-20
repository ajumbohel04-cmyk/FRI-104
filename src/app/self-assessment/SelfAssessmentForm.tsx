"use client";

import { useState, useTransition } from "react";
import { submitSelfAssessment } from "@/app/actions/assessment";

type Indicator = {
  id: string;
  statement: string;
  akhlakValue: {
    name: string;
    description: string | null;
  };
};

export default function SelfAssessmentForm({
  periodId,
  indicators,
}: {
  periodId: string;
  indicators: Indicator[];
}) {
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [isPending, startTransition] = useTransition();

  const handleRating = (indicatorId: string, rating: number) => {
    setRatings((prev) => ({ ...prev, [indicatorId]: rating }));
  };

  const handleSubmit = () => {
    if (Object.keys(ratings).length < indicators.length) {
      alert("Harap isi semua pertanyaan sebelum mengirim.");
      return;
    }
    startTransition(() => {
      submitSelfAssessment(periodId, ratings);
    });
  };

  const renderRatingButtons = (indicatorId: string) => {
    return [1, 2, 3, 4, 5].map((value) => {
      const isActive = ratings[indicatorId] === value;
      return (
        <button
          key={value}
          onClick={() => handleRating(indicatorId, value)}
          className={`py-3 px-2 border rounded-lg text-center hover:border-primary-container hover:text-primary-container transition-colors font-label-md text-label-md flex flex-col items-center gap-1 ${
            isActive ? "bg-primary-container text-on-primary border-primary-container" : "bg-surface border-border-subtle"
          }`}
        >
          <span>{value}</span>
          <span className={`text-[10px] font-normal leading-tight hidden md:block ${isActive ? "text-on-primary" : "text-secondary"}`}>
            {value === 1 && "Sangat Kurang"}
            {value === 2 && "Kurang"}
            {value === 3 && "Cukup"}
            {value === 4 && "Baik"}
            {value === 5 && "Sangat Baik"}
          </span>
        </button>
      );
    });
  };

  // Group indicators by AKHLAK value
  const groupedIndicators = indicators.reduce((acc, ind) => {
    if (!acc[ind.akhlakValue.name]) acc[ind.akhlakValue.name] = [];
    acc[ind.akhlakValue.name].push(ind);
    return acc;
  }, {} as Record<string, Indicator[]>);

  return (
    <div className="max-w-container-max mx-auto space-y-8 pb-16">
      {/* Header & Context */}
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">Self Assessment</h1>
        <p className="font-body-md text-body-md text-on-surface-variant">Isi dengan jujur sesuai perilaku Anda.</p>
      </div>

      {Object.entries(groupedIndicators).map(([valueName, inds]) => (
        <div key={valueName} className="bg-surface-card rounded-xl ambient-shadow border border-border-subtle overflow-hidden">
          {/* Card Header */}
          <div className="p-6 md:p-8 border-b border-border-subtle bg-surface-container-low/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-primary-container rounded-lg flex items-center justify-center text-on-primary">
                <span className="font-bold text-xl">{valueName[0]}</span>
              </div>
              <div>
                <h3 className="font-headline-md text-headline-md text-primary">{valueName}</h3>
                <p className="font-body-sm text-body-sm text-secondary">{inds[0].akhlakValue.description}</p>
              </div>
            </div>
          </div>

          {/* Assessment Items */}
          <div className="p-6 md:p-8 space-y-8">
            {inds.map((ind, idx) => (
              <div key={ind.id} className="space-y-4">
                <div className="flex items-start gap-4">
                  <span className="flex-shrink-0 w-8 h-8 rounded-full bg-surface-container flex items-center justify-center font-label-md text-label-md text-primary-container font-bold">{idx + 1}</span>
                  <p className="font-body-md text-body-md text-on-surface pt-1">{ind.statement}</p>
                </div>
                <div className="pl-12">
                  <div className="grid grid-cols-5 gap-2 md:gap-4 max-w-3xl">
                    {renderRatingButtons(ind.id)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Footer Actions */}
      <div className="pt-4 flex justify-end">
        <button 
          onClick={handleSubmit} 
          disabled={isPending}
          className="w-full sm:w-auto px-6 py-3 bg-primary-container text-on-primary font-label-md text-label-md rounded-lg hover:bg-primary-container/90 shadow-sm transition-colors text-center flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isPending ? 'Menyimpan...' : 'Submit Assessment'}
          {!isPending && <span className="material-symbols-outlined text-sm">arrow_forward</span>}
        </button>
      </div>
    </div>
  );
}
