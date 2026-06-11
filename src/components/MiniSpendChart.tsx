import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { formatCurrency } from '../lib/utils';
import { TrendingDown, CalendarRange } from 'lucide-react';

interface Transaction {
  id: string;
  date: string;
  amount: number;
  category: string;
  notes: string;
  type: string;
  memberId: string;
}

interface MiniSpendChartProps {
  transactions: Transaction[];
  currency: string;
}

interface DailySpend {
  date: string;
  amount: number;
  label: string;
}

export function MiniSpendChart({ transactions, currency }: MiniSpendChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 300, height: 120 });
  const [tooltip, setTooltip] = useState<{ x: number; y: number; content: string; visible: boolean }>({
    x: 0,
    y: 0,
    content: '',
    visible: false
  });

  // Calculate last 7 days spending
  const last7DaysData: DailySpend[] = React.useMemo(() => {
    const data: DailySpend[] = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateString = d.toISOString().split('T')[0];
      
      const dayExpenses = transactions.filter(
        t => t.date === dateString && t.type === 'expense'
      );
      const dayTotal = dayExpenses.reduce((sum, t) => sum + t.amount, 0);
      
      // format label like "Jun 5" or "Fri"
      const dayLabel = d.toLocaleDateString(undefined, { weekday: 'short' });
      
      data.push({
        date: dateString,
        amount: dayTotal,
        label: dayLabel
      });
    }
    return data;
  }, [transactions]);

  const total7DaySpent = React.useMemo(() => {
    return last7DaysData.reduce((sum, d) => sum + d.amount, 0);
  }, [last7DaysData]);

  // Handle container resizing
  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({
        width: Math.max(width, 150),
        height: Math.max(height, 100)
      });
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Draw D3 line chart
  useEffect(() => {
    if (!svgRef.current || last7DaysData.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // fully clear preceding draws for pixel-perfect updates

    const { width, height } = dimensions;
    const margin = { top: 12, right: 12, bottom: 20, left: 16 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    const chartGroup = svg
      .append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    // X scale
    const xScale = d3
      .scalePoint<string>()
      .domain(last7DaysData.map(d => d.label))
      .range([0, chartWidth]);

    // Y scale
    const maxAmount = d3.max(last7DaysData, d => d.amount) || 10;
    const yScale = d3
      .scaleLinear()
      .domain([0, maxAmount * 1.1]) // add cushion top padding
      .range([chartHeight, 0]);

    // Define beautiful blue-tinted gradient for the area fill below the line
    const gradientId = 'mini-chart-gradient';
    const defs = svg.append('defs');
    const linearGradient = defs
      .append('linearGradient')
      .attr('id', gradientId)
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    // Add primary matching stop colors
    linearGradient
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', 'var(--color-primary, #3b82f6)')
      .attr('stop-opacity', '0.22');

    linearGradient
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', 'var(--color-primary, #3b82f6)')
      .attr('stop-opacity', '0.00');

    // Line generator
    const lineGenerator = d3
      .line<DailySpend>()
      .x(d => xScale(d.label) || 0)
      .y(d => yScale(d.amount))
      .curve(d3.curveMonotoneX);

    // Area generator for dynamic colored bleed underneath
    const areaGenerator = d3
      .area<DailySpend>()
      .x(d => xScale(d.label) || 0)
      .y0(chartHeight)
      .y1(d => yScale(d.amount))
      .curve(d3.curveMonotoneX);

    // Draw grid horizontal line guidelines (subtle background dashes)
    chartGroup
      .append('g')
      .attr('class', 'grid-lines opacity-10')
      .selectAll('line')
      .data(yScale.ticks(3))
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', chartWidth)
      .attr('y1', d => yScale(d))
      .attr('y2', d => yScale(d))
      .attr('stroke', 'currentColor')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '2,2');

    // Draw static baseline
    chartGroup
      .append('line')
      .attr('x1', 0)
      .attr('x2', chartWidth)
      .attr('y1', chartHeight)
      .attr('y2', chartHeight)
      .attr('stroke', 'currentColor')
      .attr('class', 'text-surface-200 dark:text-surface-750')
      .attr('stroke-width', 1.5);

    // Render area path
    chartGroup
      .append('path')
      .datum(last7DaysData)
      .attr('d', areaGenerator)
      .attr('fill', `url(#${gradientId})`);

    // Render beautiful main line path
    const linePath = chartGroup
      .append('path')
      .datum(last7DaysData)
      .attr('d', lineGenerator)
      .attr('fill', 'none')
      .attr('stroke', 'var(--color-primary, #3b82f6)')
      .attr('stroke-width', 2.5)
      .attr('stroke-linecap', 'round');

    // Smooth dash offset drawing entrance animation
    const pathEl = linePath.node();
    if (pathEl) {
      const totalLength = pathEl.getTotalLength();
      linePath
        .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
        .attr('stroke-dashoffset', totalLength)
        .transition()
        .duration(700)
        .ease(d3.easeQuadOut)
        .attr('stroke-dashoffset', 0);
    }

    // Add interactive pointer hover markers
    const pointGroup = chartGroup.append('g').attr('class', 'interactive-points');

    pointGroup
      .selectAll('circle')
      .data(last7DaysData)
      .enter()
      .append('circle')
      .attr('cx', d => xScale(d.label) || 0)
      .attr('cy', d => yScale(d.amount))
      .attr('r', 4)
      .attr('class', 'fill-white stroke-primary cursor-pointer transition-all')
      .attr('stroke-width', 2)
      .on('mouseover', function (event, d) {
        // Enlarge point
        d3.select(this)
          .transition()
          .duration(100)
          .attr('r', 6.5)
          .attr('stroke-width', 3);

        const svgCoords = svgRef.current?.getBoundingClientRect();
        if (svgCoords) {
          const xPos = (xScale(d.label) || 0) + margin.left;
          const yPos = yScale(d.amount) + margin.top;
          
          setTooltip({
            x: xPos,
            y: yPos - 12,
            content: `${d.label}: ${formatCurrency(d.amount, currency)}`,
            visible: true
          });
        }
      })
      .on('mouseout', function () {
        d3.select(this)
          .transition()
          .duration(100)
          .attr('r', 4)
          .attr('stroke-width', 2);
        
        setTooltip(prev => ({ ...prev, visible: false }));
      });

    // Draw X-axis label labels at bottom ticks
    chartGroup
      .append('g')
      .attr('transform', `translate(0, ${chartHeight + 14})`)
      .attr('class', 'text-[8.5px] font-black text-surface-400 dark:text-surface-500 font-sans')
      .selectAll('text')
      .data(last7DaysData)
      .enter()
      .append('text')
      .attr('x', d => xScale(d.label) || 0)
      .attr('text-anchor', 'middle')
      .text(d => d.label);

  }, [last7DaysData, dimensions, currency]);

  return (
    <div className="card-professional !p-4 flex flex-col justify-between border-surface-250 min-h-[160px] md:min-h-0 h-full relative overflow-visible bg-[radial-gradient(circle_at_top_right,var(--color-surface-100),transparent_60%)]">
      {/* Chart Header details */}
      <div className="flex items-center justify-between gap-2.5 mb-2.5 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-danger/10 text-danger rounded-lg shrink-0">
            <TrendingDown size={14} />
          </div>
          <div>
            <h4 className="text-[10px] font-black tracking-widest uppercase text-surface-450 font-sans leading-none">Lineage Trend</h4>
            <span className="text-xs md:text-sm font-extrabold text-surface-900 dark:text-surface-100 tracking-tight block">
              7-Day Outflows
            </span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[9px] font-bold text-surface-400 dark:text-surface-555 block font-sans">
            Total Spent
          </span>
          <span className="text-xs md:text-sm font-black text-danger tracking-tight block tabular-nums">
            {formatCurrency(total7DaySpent, currency)}
          </span>
        </div>
      </div>

      {/* SVG Canvas and interactive container */}
      <div ref={containerRef} className="flex-1 w-full min-h-[85px] relative select-none">
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          className="overflow-visible text-surface-300 dark:text-surface-700"
        />

        {/* Floating Custom Overlay Tooltip */}
        {tooltip.visible && (
          <div
            className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full bg-surface-950/95 dark:bg-surface-800 text-white dark:text-surface-100 text-[10px] md:text-[11px] font-bold py-1 px-2.5 rounded-lg shadow-xl border border-surface-700/80 dark:border-surface-650/80 whitespace-nowrap leading-tight transition-all duration-75"
            style={{
              left: `${tooltip.x}px`,
              top: `${tooltip.y}px`,
            }}
          >
            {tooltip.content}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1 border-4 border-transparent border-t-surface-950/95 dark:border-t-surface-800" />
          </div>
        )}
      </div>
    </div>
  );
}
