<?php

declare(strict_types=1);

namespace FlipPlay\Media;

abstract class Media
{
    public function __construct(
        protected int $id,
        protected string $title,
        protected string $genre,
        protected int $year,
        protected float $rating
    ) {
    }

    public function getId(): int
    {
        return $this->id;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function getGenre(): string
    {
        return $this->genre;
    }

    public function getYear(): int
    {
        return $this->year;
    }

    public function getRating(): float
    {
        return $this->rating;
    }

    abstract public function getType(): string;

    abstract public function getDetails(): string;

    public function getSummary(): string
    {
        return sprintf(
            '[%s] %s (%d) - %.1f',
            $this->getType(),
            $this->getTitle(),
            $this->getYear(),
            $this->getRating()
        );
    }

    public function __toString(): string
    {
        return $this->getSummary();
    }
}
