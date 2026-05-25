import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";

type PaginationButtonProps = {
  currentPage: number;
  totalItems: number;
  setCurrentPage: (page: number) => void;
};

const ITEMS_PER_PAGE = 20;

export const PaginationButton = ({ currentPage, totalItems, setCurrentPage }: PaginationButtonProps) => {
  const isPrevButtonDisabled = currentPage === 0;
  const isNextButtonDisabled = currentPage + 1 >= Math.ceil(totalItems / ITEMS_PER_PAGE);

  const prevButtonClass = isPrevButtonDisabled ? "btn-disabled cursor-default" : "btn-primary";
  const nextButtonClass = isNextButtonDisabled ? "btn-disabled cursor-default" : "btn-primary";

  if (isNextButtonDisabled && isPrevButtonDisabled) return null;

  return (
    <div className="mt-10 justify-center flex gap-6 mx-5 items-center relative z-10">
      <button
        className={`btn btn-circle btn-lg ${prevButtonClass} ${!isPrevButtonDisabled && 'glass-card border-none bg-base-100/50 hover:bg-primary hover:text-white shadow-xl shadow-primary/10 hover:shadow-primary/30 transition-all duration-300 hover:-translate-x-1'}`}
        disabled={isPrevButtonDisabled}
        onClick={() => setCurrentPage(currentPage - 1)}
      >
        <ArrowLeftIcon className="h-6 w-6" />
      </button>
      
      <div className="flex flex-col items-center">
        <span className="self-center text-base-content/80 font-bold px-6 py-2 bg-base-100/40 backdrop-blur-md rounded-2xl text-lg border border-white/10 shadow-inner min-w-[120px] text-center">
          Page <span className="text-primary text-xl ml-1">{currentPage + 1}</span>
        </span>
        <span className="text-xs opacity-40 mt-2 font-mono uppercase tracking-widest">
          {Math.ceil(totalItems / ITEMS_PER_PAGE)} Total
        </span>
      </div>

      <button
        className={`btn btn-circle btn-lg ${nextButtonClass} ${!isNextButtonDisabled && 'glass-card border-none bg-base-100/50 hover:bg-primary hover:text-white shadow-xl shadow-primary/10 hover:shadow-primary/30 transition-all duration-300 hover:translate-x-1'}`}
        disabled={isNextButtonDisabled}
        onClick={() => setCurrentPage(currentPage + 1)}
      >
        <ArrowRightIcon className="h-6 w-6" />
      </button>
    </div>
  );
};
