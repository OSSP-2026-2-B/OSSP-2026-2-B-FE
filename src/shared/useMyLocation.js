import { useEffect, useState } from "react";

// 브라우저 위치를 계속 받아옴. 권한 거부·미지원이면 null
export default function useMyLocation() {
    const [location, setLocation] = useState(null);

    useEffect(() => {
        if (!navigator.geolocation) return;
        const id = navigator.geolocation.watchPosition(
            ({ coords }) => setLocation({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
            () => setLocation(null),
            { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
        );
        return () => navigator.geolocation.clearWatch(id);
    }, []);

    return location;
}
