import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Navigation, Star, ExternalLink, ArrowRight, Loader2 } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { fetchMesses } from '../../services/databaseService';
import { getMessPlaceholderImage } from '../../utils/foodImages';
import type { Mess } from '../../types/database';

export const MapViewPage: React.FC = () => {
  const [messes, setMesses] = useState<Mess[]>([]);
  const [selectedMess, setSelectedMess] = useState<Mess | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      const { data } = await fetchMesses();
      if (data && data.length > 0) {
        setMesses(data);
        setSelectedMess(data[0]);
      }
      setIsLoading(false);
    }
    load();
  }, []);

  const campusReference = {
    name: 'D. Y. Patil College of Engineering, Akurdi',
    address: 'Sector 29, Nigdi Pradhikaran, Akurdi, Pune, Maharashtra 411044',
  };

  // Deterministic 2D layout coordinates for displaying pins in the visual canvas
  const getPinOffsets = (index: number) => {
    const angle = (index * (360 / 14) * Math.PI) / 180;
    const distance = 90 + (index % 3) * 45;
    return {
      x: Math.round(Math.cos(angle) * distance),
      y: Math.round(Math.sin(angle) * distance * 0.75),
    };
  };

  const directionsUrl = selectedMess
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${selectedMess.name} ${selectedMess.address || 'Akurdi Pune'}`
      )}`
    : '#';

  return (
    <div className="w-full space-y-6 pb-12">
      <PageHeader
        title="Campus Dining Map"
        description="Explore mess locations around D. Y. Patil College of Engineering, Akurdi."
        badge={<Badge variant="blue" size="sm" dot>{messes.length} Campus Messes</Badge>}
      />

      {isLoading ? (
        <div className="py-24 text-center space-y-3 bg-white rounded-2xl border border-slate-200">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-xs text-slate-500">Loading campus map records...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Visual Map Canvas */}
          <div className="lg:col-span-8">
            <Card className="border-slate-200 overflow-hidden shadow-subtle">
              <div className="relative h-[520px] lg:h-[620px] bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-200 flex items-center justify-center p-6 select-none overflow-hidden">
                {/* Subtle Grid Lines */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_50%,#000_70%,transparent_100%)] opacity-75" />

                {/* Campus Center Landmark Pin */}
                <div className="absolute z-20 flex flex-col items-center">
                  <div className="h-11 w-11 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xl ring-4 ring-blue-500/20">
                    <Navigation className="h-5 w-5 text-white" />
                  </div>
                  <div className="mt-1 px-3 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold tracking-wide shadow-md">
                    DYPCOE Campus
                  </div>
                </div>

                {/* Campus Mess Pins */}
                {messes.map((mess, index) => {
                  const offsets = getPinOffsets(index);
                  const isSelected = selectedMess?.id === mess.id;

                  return (
                    <button
                      key={mess.id}
                      onClick={() => setSelectedMess(mess)}
                      style={{
                        transform: `translate(${offsets.x}px, ${offsets.y}px)`,
                      }}
                      className={`absolute z-30 flex flex-col items-center transition-all duration-200 cursor-pointer ${
                        isSelected ? 'scale-115 z-40' : 'hover:scale-105 opacity-90'
                      }`}
                    >
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center shadow-md transition-colors ${
                          isSelected
                            ? 'bg-blue-600 text-white ring-4 ring-blue-500/30'
                            : 'bg-white text-slate-700 border border-slate-300 hover:border-blue-500'
                        }`}
                      >
                        <MapPin className="h-4 w-4" />
                      </div>
                      <span
                        className={`mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-xs whitespace-nowrap max-w-[110px] truncate ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-white/95 border border-slate-200 text-slate-800'
                        }`}
                      >
                        {mess.name}
                      </span>
                    </button>
                  );
                })}

                {/* Bottom Overlay Info */}
                <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-slate-200 text-[11px] text-slate-600 space-y-0.5 shadow-sm max-w-xs">
                  <p className="font-bold text-slate-900">{campusReference.name}</p>
                  <p className="text-[10px] text-slate-500 truncate">{campusReference.address}</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Selected Mess Details Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            {selectedMess ? (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-subtle p-5 space-y-4">
                {/* Food Image Placeholder */}
                <div className="relative h-36 w-full bg-slate-100 rounded-xl overflow-hidden">
                  <img
                    src={getMessPlaceholderImage(selectedMess.id)}
                    alt="Representative food visual"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2 right-2 text-white">
                    <h3 className="font-bold text-sm leading-snug truncate">
                      {selectedMess.name}
                    </h3>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-slate-600 flex items-start gap-1">
                    <MapPin className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{selectedMess.address || 'Akurdi, Nigdi, Pune'}</span>
                  </p>

                  {selectedMess.public_rating ? (
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/80 w-fit">
                      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                      <span>{selectedMess.public_rating.toFixed(1)}</span>
                      {selectedMess.public_review_count ? (
                        <span className="text-[10px] text-slate-500">
                          ({selectedMess.public_review_count} ratings)
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="pt-2 space-y-2">
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <Button
                      size="sm"
                      className="w-full justify-center"
                      rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    >
                      Get Directions
                    </Button>
                  </a>

                  <Link to={`/messes/${selectedMess.id}`} className="block">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-center"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      View Details
                    </Button>
                  </Link>
                </div>
              </div>
            ) : null}

            {/* Quick Mess List */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                All Campus Messes ({messes.length})
              </h4>
              <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                {messes.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMess(m)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between ${
                      selectedMess?.id === m.id
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{m.name}</span>
                    <MapPin className="h-3 w-3 text-slate-400 shrink-0 ml-1" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
