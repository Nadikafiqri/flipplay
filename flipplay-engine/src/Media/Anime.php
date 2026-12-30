<?php

declare(strict_types=1);

namespace FlipPlay\Media;

final class Anime extends Media
{
    public function __construct(
        int $id,
        string $title,
        string $genre,
        int $year,
        float $rating,
        private int $episodes,
        private string $studio
    ) {
        parent::__construct($id, $title, $genre, $year, $rating);
    }

    public function getType(): string
    {
        return 'Anime';
    }

    public function getDetails(): string
    {
        return sprintf(
            '%d episode - Studio %s',
            $this->episodes,
            $this->studio
        );
    }

    public function getEpisodes(): int
    {
        return $this->episodes;
    }

    public function getStudio(): string
    {
        return $this->studio;
    }
}
