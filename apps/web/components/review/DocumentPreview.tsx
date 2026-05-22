import React, { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ZoomIn, ZoomOut, Maximize2, Minimize2, Frame, RefreshCw, AlertTriangle } from "lucide-react";

export interface LowConfidenceArea {
  fieldName: string;
  confidence: number;
  reason: string;
  page?: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DocumentPreviewProps {
  documentId: string;
  originalFilename: string;
  fileType: string;
  lowConfidenceAreas: LowConfidenceArea[];
}

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  documentId,
  originalFilename,
  fileType,
  lowConfidenceAreas = [],
}) => {
  const [zoom, setZoom] = useState<number>(100);
  const [fitMode, setFitMode] = useState<"width" | "height" | "none">("none");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hoveredArea, setHoveredArea] = useState<LowConfidenceArea | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [fileObjectUrl, setFileObjectUrl] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageWrapperRef = useRef<HTMLDivElement>(null);

  const isPdf = fileType === "application/pdf";

  useEffect(() => {
    if (!documentId) return;
    let objectUrl: string | null = null;

    const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8787").replace(/\/$/, "");
    import("js-cookie").then(({ default: Cookies }) => {
      const token = Cookies.get("doculens_token");
      fetch(`${API_URL}/api/documents/${documentId}/file`, {
        headers: token ? { "Authorization": `Bearer ${token}` } : {},
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load document file");
          return res.blob();
        })
        .then((blob) => {
          objectUrl = URL.createObjectURL(blob);
          setFileObjectUrl(objectUrl);
        })
        .catch(() => setFileObjectUrl(null));
    });

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [documentId]);

  // Fit width/height calculations
  useEffect(() => {
    if (!containerRef.current || fitMode === "none") return;

    const containerWidth = containerRef.current.clientWidth - 48; // padding buffer
    const containerHeight = containerRef.current.clientHeight - 96;

    if (fitMode === "width") {
      const calculatedZoom = Math.min(Math.round((containerWidth / 600) * 100), 200);
      setZoom(calculatedZoom);
    } else if (fitMode === "height") {
      const calculatedZoom = Math.min(Math.round((containerHeight / 848) * 100), 200);
      setZoom(calculatedZoom);
    }
  }, [fitMode]);

  // Draw coordinate overlays on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear previous drawing
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    lowConfidenceAreas.forEach((area) => {
      const isLow = area.confidence < 0.5;
      const color = isLow ? "rgba(239, 68, 68, 1)" : "rgba(245, 158, 11, 1)"; // Tailwind red-500 vs amber-500
      const bgColor = isLow ? "rgba(239, 68, 68, 0.15)" : "rgba(245, 158, 11, 0.1)";

      // Draw bounding box
      ctx.fillStyle = bgColor;
      ctx.fillRect(area.x, area.y, area.width, area.height);

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.strokeRect(area.x, area.y, area.width, area.height);

      // Add a border highlight if hovered
      if (hoveredArea && hoveredArea.fieldName === area.fieldName) {
        ctx.fillStyle = isLow ? "rgba(239, 68, 68, 0.25)" : "rgba(245, 158, 11, 0.2)";
        ctx.fillRect(area.x, area.y, area.width, area.height);
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.strokeRect(area.x, area.y, area.width, area.height);
        ctx.shadowBlur = 0; // reset
      }
    });
  }, [lowConfidenceAreas, hoveredArea]);

  // Track mouse coordinates on Canvas to handle hover tooltips
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    // Mouse coordinates mapped to standard A4 canvas space (600x848)
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    let matchedArea: LowConfidenceArea | null = null;

    for (const area of lowConfidenceAreas) {
      if (
        mouseX >= area.x &&
        mouseX <= area.x + area.width &&
        mouseY >= area.y &&
        mouseY <= area.y + area.height
      ) {
        matchedArea = area;
        break;
      }
    }

    if (matchedArea) {
      setHoveredArea(matchedArea);
      // Tooltip position relative to viewport / wrapper
      const wrapperRect = imageWrapperRef.current?.getBoundingClientRect();
      if (wrapperRect) {
        const topOffset = (matchedArea.y / scaleY) + 16;
        const leftOffset = (matchedArea.x / scaleX) + (matchedArea.width / scaleX) / 2;
        setTooltipPos({
          x: leftOffset,
          y: topOffset,
        });
      }
    } else {
      setHoveredArea(null);
    }
  };

  const handleMouseLeave = () => {
    setHoveredArea(null);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "bg-sidebar-bg flex flex-col relative overflow-hidden transition-all duration-300",
        isFullscreen ? "fixed inset-0 z-50 w-screen h-screen" : "w-full h-full"
      )}
    >
      {/* Zoom / fit toolbar */}
      <div className="h-[48px] bg-[#1e293b]/70 backdrop-blur-sm border-b border-white/10 flex items-center justify-between px-md flex-none z-10 select-none">
        <div className="flex items-center bg-black/20 rounded-md p-1 border border-white/5 gap-0.5">
          <button
            onClick={() => {
              setFitMode("none");
              setZoom(Math.max(zoom - 25, 25));
            }}
            className="w-8 h-8 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Zoom out"
          >
            <ZoomOut className="h-[18px] w-[18px]" />
          </button>
          <span className="font-mono text-xs text-white/90 px-3 border-x border-white/10 min-w-[60px] text-center">
            {zoom}%
          </span>
          <button
            onClick={() => {
              setFitMode("none");
              setZoom(Math.min(zoom + 25, 200));
            }}
            className="w-8 h-8 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Zoom in"
          >
            <ZoomIn className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Fit width */}
          <button
            onClick={() => setFitMode(fitMode === "width" ? "none" : "width")}
            className={cn(
              "w-8 h-8 flex items-center justify-center rounded transition-colors text-white/70 hover:text-white hover:bg-white/10",
              fitMode === "width" && "bg-white/15 text-white"
            )}
            title="Fit to width"
          >
            <Frame className="h-[18px] w-[18px]" />
          </button>

          {/* Fit page height */}
          <button
            onClick={() => setFitMode(fitMode === "height" ? "none" : "height")}
            className={cn(
              "w-8 h-8 flex items-center justify-center rounded transition-colors text-white/70 hover:text-white hover:bg-white/10",
              fitMode === "height" && "bg-white/15 text-white"
            )}
            title="Fit to height"
          >
            <Maximize2 className="h-[18px] w-[18px]" />
          </button>

          {/* Reset Zoom */}
          <button
            onClick={() => {
              setFitMode("none");
              setZoom(100);
            }}
            className="w-8 h-8 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Reset Zoom"
          >
            <RefreshCw className="h-[16px] w-[16px]" />
          </button>

          <div className="h-4 w-px bg-white/10 mx-1"></div>

          {/* Toggle Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="w-8 h-8 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 rounded transition-colors"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="h-[18px] w-[18px]" /> : <Maximize2 className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>

      {/* Document Workspace */}
      <div className="flex-1 overflow-auto p-8 relative flex items-start justify-center custom-scrollbar">
        {/* Document Wrapper with Zoom Scaling */}
        <div
          ref={imageWrapperRef}
          className="relative bg-white shadow-[0_0_50px_rgba(0,0,0,0.3)] w-[600px] h-[848px] border border-white/10 rounded-sm origin-top mx-auto select-none transition-transform duration-200"
          style={{
            transform: `scale(${zoom / 100})`,
            marginBottom: `${Math.max(0, (zoom / 100) * 848 - 848)}px`,
            marginRight: `${Math.max(0, (zoom / 100) * 600 - 600)}px`,
          }}
        >
          {/* Document Preview */}
          {fileObjectUrl && isPdf ? (
            <iframe
              src={fileObjectUrl}
              title={originalFilename}
              className="absolute inset-0 w-full h-full border-0 rounded-sm"
            />
          ) : (
            <img
              src={fileObjectUrl || undefined}
              alt={originalFilename}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none rounded-sm bg-white"
            />
          )}

          {/* Overlay interactive canvas */}
          <canvas
            ref={canvasRef}
            width={600}
            height={848}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="absolute inset-0 w-full h-full cursor-crosshair z-10"
            data-testid="annotation-canvas"
          />

          {/* Interactive Bounding Box Floating Tooltip */}
          {hoveredArea && (
            <div
              className="absolute z-20 bg-slate-900 border border-white/15 text-white p-3 rounded-lg shadow-xl pointer-events-none w-56 transform -translate-x-1/2 flex flex-col gap-1.5 transition-all duration-150 animate-in fade-in zoom-in-95"
              style={{
                left: `${tooltipPos.x}px`,
                top: `${tooltipPos.y}px`,
              }}
            >
              <div className="flex items-center gap-1.5">
                <AlertTriangle
                  className={cn(
                    "h-4 w-4 shrink-0",
                    hoveredArea.confidence < 0.5 ? "text-error" : "text-warning"
                  )}
                />
                <span className="font-bold text-xs uppercase tracking-wider text-white">
                  {hoveredArea.fieldName.replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-[11px] text-white/70 leading-normal">
                {hoveredArea.reason}
              </p>
              <div className="flex items-center gap-1 mt-0.5 border-t border-white/5 pt-1.5">
                <span className="text-[10px] text-white/40">Confidence:</span>
                <span
                  className={cn(
                    "text-[10px] font-mono font-bold",
                    hoveredArea.confidence < 0.5 ? "text-error" : "text-warning"
                  )}
                >
                  {Math.round(hoveredArea.confidence * 100)}%
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
