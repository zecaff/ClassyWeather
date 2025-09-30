import {useEffect, useState} from "react";


type WeatherDay = {
    max:number,
    min:number,
    time:string,
    weathercode:number
}

type WeatherData = Record<string, string[] | number[]>

function getWeatherIcon(wmoCode: any) {
    const icons = new Map([
        [[0], "☀️"],
        [[1], "🌤"],
        [[2], "⛅️"],
        [[3], "☁️"],
        [[45, 48], "🌫"],
        [[51, 56, 61, 66, 80], "🌦"],
        [[53, 55, 63, 65, 57, 67, 81, 82], "🌧"],
        [[71, 73, 75, 77, 85, 86], "🌨"],
        [[95], "🌩"],
        [[96, 99], "⛈"],
    ]);
    const arr = [...icons.keys()].find((key) => key.includes(wmoCode));
    if (!arr) return "NOT FOUND";
    return icons.get(arr);
}

function convertToFlag(countryCode: string) {
    const codePoints = countryCode
        .toUpperCase()
        .split("")
        .map((char) => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
}

function convertToWeathers(weatherData : WeatherData):WeatherDay[]{
    const {temperature_2m_max:maxs,
        temperature_2m_min:mins,
        time,
        weathercode} = weatherData

    return maxs.map((max, i) => {return {max:+max, min:+mins[i],time:`${time[i]}`, weathercode:+weathercode[i]}})
}

function formatDay(dateStr: string | number | Date) {
    const today = new Date()
    const inputDay= new Date(dateStr)

    return today.getDay() === inputDay.getDay()? 'Today':  new Intl.DateTimeFormat("en", {
        weekday: "short",
    }).format(new Date(dateStr));
}

async function getWeather(location: any) {
    try {
        // 1) Getting location (geocoding)
        const geoRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${location}`
        );
        const geoData = await geoRes.json();
        console.log(geoData);

        if (!geoData.results) throw new Error("Location not found");

        const { latitude, longitude, timezone, name, country_code } =
            geoData.results.at(0);
        console.log(`${name} ${convertToFlag(country_code)}`);

        // 2) Getting actual weather
        const weatherRes = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&timezone=${timezone}&daily=weathercode,temperature_2m_max,temperature_2m_min`
        );
        const weatherData = await weatherRes.json();
        console.log(weatherData.daily);
    } catch (err) {
        console.log(err);
    }
}

function Day({weather}: {weather:WeatherDay}) {
    return <div className="day">
        <span>{getWeatherIcon(weather.weathercode)}</span>
        <p>{formatDay(weather.time)}</p>
        <p>{`${weather.min}º - `} <b>{`${weather.max}º`}</b></p>
    </div>
}

export default function App(){
    const [location, setLocation] = useState("")
    const [isLoading, setIsLoading] = useState(true)
    const [locationFlag, setLocationFlag] = useState("")
    const [weekWeather, setWeekWeather] = useState<WeatherDay[]>([])

    useEffect(() => {
        const controller = new AbortController()
        setIsLoading(true)
        async function getWeather(){
            try{
                const geoRes = await fetch(
                    `https://geocoding-api.open-meteo.com/v1/search?name=${location}`
                );
                const geoData = await geoRes.json();
                if (!geoData.results) throw new Error("Location not found");

                const { latitude, longitude, timezone, name, country_code } = geoData.results.at(0);
                setLocationFlag(convertToFlag(country_code))
                const weatherRes = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&timezone=${timezone}&daily=weathercode,temperature_2m_max,temperature_2m_min`
                );
                const weatherData = await weatherRes.json();
                const weekWeather = convertToWeathers(weatherData.daily);
                setWeekWeather(weekWeather)
                console.log(weatherData.daily);
            }catch (err:any){

            }
        }
        getWeather()
        setIsLoading(false)
        return function () {controller.abort();}
    }, [location]);



    return <div className="app">
        <h1>Classy Weather</h1>
        <input placeholder={"Search for Location..."} value={location} type="text" onChange={(e) => setLocation(e.target.value)}/>
        {location? <h2>{isLoading? "Loading..." : `Weather for ${location} ${locationFlag}`}</h2> : null}
        <div className="weather">
            {weekWeather.map((day, i) => <Day key={i} weather={day} />)}
        </div>
    </div>
}